// Local, disposable Supabase only. Never print auth responses, credentials or environment.
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {homedir} from 'node:os';
import {setTimeout as wait} from 'node:timers/promises';

export async function verifyApi(db, project, visual, expectedDoc) {
  const base = 'http://127.0.0.1:54321';
  const port = execFileSync('docker',['port','supabase_kong_'+project,'8000/tcp'],{encoding:'utf8'}).trim();
  if(port !== '127.0.0.1:54321') throw Error('Expected isolated API on loopback');
  let env;
  try {
    env=execFileSync('npx',['--yes','supabase@3.8.0','status','--workdir',homedir()+'/'+project,'-o','env'],
      {encoding:'utf8',stdio:['ignore','pipe','ignore']});
  } catch {throw Error('Local CLI status unavailable')}
  const key=env.match(/^ANON_KEY=["']?([^"'\s]+)/m)?.[1] || env.match(/^PUBLISHABLE_KEY=["']?([^"'\s]+)/m)?.[1];
  if(!key)throw Error('Local API key unavailable');
  let count=0;
  const check=(ok,label,status='')=>{
    if(!ok)throw Error('Local API assertion failed: '+label+' '+status);
    console.log('PASS HTTP',++count,label);
  };
  async function call(session,path,body,method=body===undefined?'GET':'POST'){
    const raw=Buffer.isBuffer(body);
    const headers={apikey:key,'Content-Type':raw?'image/webp':'application/json'};
    if(session)headers.Authorization='Bearer '+session.access_token;
    if(method==='PATCH')headers.Prefer='return=representation';
    const r=await fetch(base+path,{method,headers,body:raw?body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(15000)});
    const data=r.headers.get('content-type')?.includes('json')?await r.json():await r.arrayBuffer();
    return {status:r.status,ok:r.ok,data};
  }
  async function login(name){
    const email=name+'-'+randomUUID()+'@example.invalid',password=randomUUID()+'!A7';
    const signup=await call(null,'/auth/v1/signup',{email,password});
    check(signup.ok,name+' test user created',signup.status);
    const login=await call(null,'/auth/v1/token?grant_type=password',{email,password});
    check(login.ok&&login.data.user?.id&&login.data.access_token,name+' password sign-in',login.status);
    return login.data;
  }
  await db.query("notify pgrst, 'reload schema'");
  const owner=await login('owner'),a=await login('clienta'),b=await login('clientb');
  await db.query('insert into public.studio_access(account,is_super) values($1,true)',[owner.user.id]);
  await db.query('update netash_private.publisher set account=$1',[owner.user.id]);
  for(const [user,site] of [[a,'api-alpha'],[b,'api-bravo']]){
    await db.query("insert into public.studio_drafts(slug,body) values($1,'{}')",[site]);
    await db.query("insert into public.studio_clients(slug,email,can_edit) values($1,$2,true)",[site,user.user.email]);
  }
  await wait(1200);
  const rest='/rest/v1/',drafts=rest+'studio_drafts?select=slug,rev';
  const rpc=(who,name,body)=>call(who,rest+'rpc/studio_'+name,body);
  for(const [user,site] of [[a,'api-alpha'],[b,'api-bravo']]){
    const claim=await rpc(user,'claim',{});
    check(claim.ok,site+' verified membership claim',claim.status);
    const list=await call(user,drafts);
    check(list.ok&&list.data.length===1&&list.data[0].slug===site,site+' sees own project only',list.status);
  }
  const cross=await call(b,rest+'studio_drafts?slug=eq.api-alpha',{body:{first:'wrong'}},'PATCH');
  check(cross.ok&&cross.data.length===0,'cross-project edit blocked',cross.status);
  const own=await call(a,rest+'studio_drafts?slug=eq.api-alpha',{body:{first:'Reviewed',projectName:'private'}},'PATCH');
  check(own.ok&&own.data[0]?.rev,'own draft saved',own.status);
  const args={site:'api-alpha',expected:own.data[0].rev};
  const submitted=await rpc(a,'submit',args);
  check(submitted.ok&&submitted.data===true,'client submission accepted',submitted.status);
  const document={first:'Reviewed',blocks:[],payment:'Off'};
  const release=who=>rpc(who,'release',{...args,document});
  for(const who of [a,b]){
    const denied=await release(who);
    check(denied.status===403&&denied.data.code==='42501','client release denied by database',denied.status);
  }
  const direct=await call(a,rest+'studio_live',{slug:args.site,body:document});
  check(direct.status===403,'direct publication blocked',direct.status);
  const publicPath=rest+'studio_live?slug=eq.api-alpha&select=body';
  const before=await call(null,publicPath);
  check(before.ok&&before.data.length===0,'anonymous visitor sees no unapproved copy',before.status);
  const approved=await release(owner);
  check(approved.ok&&approved.data===true,'designated owner publishes submitted copy',approved.status);
  const published=await call(null,publicPath);
  check(published.ok&&published.data[0]?.body?.first==='Reviewed'&&!('projectName' in published.data[0].body),'visitor sees approved content without private name',published.status);
  const replay=await release(owner);
  check(replay.ok&&replay.data===false,'approval cannot be replayed',replay.status);
  const allowed=await rpc(owner,'can_publish',{});
  check(allowed.data===true,'only configured owner has publishing controls',allowed.status);
  const limited=await rpc(a,'can_publish',{});
  check(limited.data===false,'editor cannot see owner controls',limited.status);
  const saved=await call(a,rest+'studio_drafts?slug=eq.api-alpha',{body:visual},'PATCH');
  const visualArgs={site:'api-alpha',expected:saved.data[0].rev};
  const unsubmitted=await rpc(owner,'publication_preview',visualArgs);
  check(unsubmitted.data.state==='resubmit','changed Visual requires submission');
  await rpc(a,'submit',visualArgs);
  const preview=await rpc(owner,'publication_preview',visualArgs);
  check(preview.data.state==='ready'&&JSON.stringify(preview.data.document)===JSON.stringify(expectedDoc),'owner sees projected Visual demo');
  const forbidden=await rpc(a,'publication_preview',visualArgs);
  check(forbidden.status===403,'client cannot access owner review RPC');
  const altered=await rpc(owner,'release',{...visualArgs,document:{...expectedDoc,first:'substitute'}});
  check(!altered.ok,'substitution rejected');
  const browserTest=await import('./browser-checks.mjs');
  await db.query('insert into public.studio_access(account,is_super) values($1,true)',[b.user.id]);
  const second=await rpc(b,'can_publish',{});
  check(second.data===false,'second super administrator lacks publishing role',second.status);
  const forbiddenRelease=await rpc(b,'release',{...visualArgs,document:expectedDoc});
  check(forbiddenRelease.status===403,'second super administrator cannot publish exact Visual copy',forbiddenRelease.status);
  await browserTest.run({owner,a,b,base,key});
  await db.query('delete from public.studio_access where account=$1',[b.user.id]);
  const result=await call(null,publicPath);
  check(JSON.stringify(result.data[0].body)===JSON.stringify(expectedDoc),'browser published exact reviewed Visual demo');
  const standard={...visual,demo:false,email:'contact@example.invalid',payment:'Off',blocks:[],extra:[],social:[]};
  const updated=await call(a,rest+'studio_drafts?slug=eq.api-alpha',{body:standard},'PATCH');
  const stdArgs={site:'api-alpha',expected:updated.data[0].rev};
  await rpc(a,'submit',stdArgs);
  const normal=await rpc(owner,'publication_preview',stdArgs);
  check(normal.data.document?.visual?.nodes[1]?.children[0]==='Edited heading'&&normal.data.document.email===standard.email,'standard Visual page preserves edited content and intended email');
  const normalPost=await rpc(owner,'release',{...stdArgs,document:normal.data.document});
  check(normalPost.data===true,'owner publishes non-demo Visual submission',normalPost.status);
  const publicSite=await call(null,publicPath);
  check(publicSite.data[0].body.demo===false&&publicSite.data[0].body.visual.nodes[2].a.src.endsWith('/new.jpg'),'non-demo Visual image edit survives publication');
  const object='/storage/v1/object/studio-photos/api-alpha/'+randomUUID()+'.webp';
  const photo=Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA','base64');
  const uploaded=await call(a,object,photo);
  check(uploaded.ok,'own private upload succeeds',uploaded.status);
  const read=object.replace('/object/','/object/authenticated/');
  const mine=await call(a,read);
  check(mine.ok&&Buffer.from(mine.data).equals(photo),'own private media readable',mine.status);
  const other=await call(b,read);
  check([400,403,404].includes(other.status),'unrelated client cannot read private media',other.status);
  await db.query('delete from public.studio_clients where account=$1',[a.user.id]);
  const revoked=await call(a,drafts);
  check(revoked.ok&&revoked.data.length===0,'existing session loses revoked project',revoked.status);
  const removed=await call(a,read);
  check([400,403,404].includes(removed.status),'existing session loses revoked media',removed.status);
  console.log('PASS HTTP total',count);
}
