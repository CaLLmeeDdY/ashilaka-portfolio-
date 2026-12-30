import pg from 'pg';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {PGlite} from '@electric-sql/pglite';
const project=process.argv[2];
const embedded=project==='--embedded';
async function database(){
if(embedded) return new PGlite();
if(!/^netashqa[a-f0-9]{12}$/.test(project)) throw Error('Start via start.sh');
const port=execFileSync('docker',['port','supabase_db_'+project,'5432/tcp'],{encoding:'utf8'}).trim();
if(port!=='127.0.0.1:54322') throw Error('Expected a new local-only database on port 54322. Stopping.');
const db=new pg.Client({host:'127.0.0.1',port:54322,database:'postgres',user:'postgres',password:'postgres',ssl:false,connectionTimeoutMillis:4000});
await db.connect();
return db;
}
const db=await database();
const sql=async s=>(await db.query(s)).rows;
const exec=s=>embedded?db.exec(s):db.query(s);
const file=p=>exec(readFileSync(p,'utf8'));
const id=n=>'20000000-0000-4000-8000-'+String(n).padStart(12,'0');
const actor=n=>exec("reset role;set request.jwt.claim.sub='"+(n?id(n):'')+"';set role "+(n?'authenticated':'anon'));
const root=()=>exec("reset role;set request.jwt.claim.sub=''");
try{
if(embedded) {
await exec(`create role authenticated nologin; create role anon nologin;
create schema auth;create schema storage;
grant usage on schema public,auth,storage to authenticated,anon;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,is_anonymous boolean default false,deleted_at timestamptz,banned_until timestamptz);
create table storage.buckets(id text,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(bucket_id text,name text);
alter table storage.objects enable row level security;
grant select,insert,delete,update on storage.objects to anon,authenticated;`);
}
const [pre]=await sql("select to_regclass('public.studio_access') is null and not exists(select from auth.users) and not exists(select from storage.buckets) as empty");
if (!pre.empty) throw Error('Expected an empty test database');
for(const suffix of ['','-clients','-review','-approval','-history']) await file('../../studio'+suffix+'.sql');
await file('candidate.sql');
await file('candidate.sql'); // repeat to check migration idempotence
await exec(`insert into auth.users(id,email,email_confirmed_at) values ('${id(1)}','owner@example.invalid',now());insert into public.studio_access values('${id(1)}',true)`);
await exec(`insert into netash_private.publisher(account) values('${id(1)}')`);
await file('regression.sql');
console.log('PASS original regression transaction');
let passed=0;
const ok=(flag,name)=>{if(!flag)throw Error('FAIL '+name);console.log('PASS',++passed,name)};
const yes=async(s,name)=>ok((await sql('select ('+s+') as result'))[0].result===true,name);
const denied=async(s,name,pattern=/42501/)=>{
 let failure;
 try{await sql(s)}catch(e){failure=e}
 ok(failure && pattern.test(failure.code+' '+failure.message),name);
};
const rev=async site=>(await sql("select rev from studio_drafts where slug='"+site+"'"))[0].rev;
const body='{"first":"Approved","blocks":[],"payment":"Off"}';
const release=(r,doc=body)=>"public.studio_release('alpha','"+r+"','"+doc+"')";
const ticket='40000000-0000-4000-8000-000000000099';
await root();
for(const n of [2,3,4,5,6])await exec(`insert into auth.users(id,email,email_confirmed_at) values('${id(n)}','qa${n}@example.invalid',now())`);
await exec(`insert into studio_access values('${id(5)}',false),('${id(6)}',true);
insert into studio_drafts(slug,body) values('alpha','{}'),('bravo','{}'),('netash','{}');
insert into studio_reviews(slug,project,body) values ('alpha','A','{"first":"private A"}'),('bravo','B','{"first":"private B"}');
insert into studio_clients(slug,email,can_edit) values ('alpha','qa2@example.invalid',true),('bravo','qa3@example.invalid',true),('alpha','qa4@example.invalid',false);
update studio_clients set review_key='${ticket}',valid_until=now()+interval '1 hour' where email='qa2@example.invalid';`);
for(const n of [2,3,4]){await actor(n);await sql('select public.studio_claim()')}
for(const [n,a,b] of [[2,'alpha','bravo'],[3,'bravo','alpha']]){
 await actor(n);
 await yes(`(select array_agg(slug) from studio_drafts)=array['${a}']`,a+' sees only own draft');
 await yes(`public.studio_portal(null,'${a}',null)->>'slug'='${a}'`,a+' can open own review');
 await denied(`select public.studio_portal(null,'${b}',null)`,a+' cannot open other review',/No review access/);
 await denied(`select public.studio_portal(null,'${b}','test')`,a+' cannot comment on other review',/No review access/);
 ok(!(await sql(`update studio_drafts set body='{}' where slug='${b}' returning slug`)).length,a+' cannot change other draft');
 ok(!(await sql(`delete from studio_drafts where slug='${b}' returning slug`)).length,a+' cannot delete other draft');
 await denied(`select public.studio_submit('${b}',gen_random_uuid())`,a+' cannot submit other draft',/Editor required/);
 await denied(`insert into studio_live(slug,body) values('${a}','{}')`,a+' cannot write live directly');
 await denied(`select studio_release('${a}',gen_random_uuid(),'{}')`,a+' cannot publish by RPC');
 await denied(`insert into public.studio_access(account,is_super) values('${id(n)}',true)`,a+' cannot self-promote');
 await denied(`insert into studio_clients(slug,email,can_edit) values('${b}','other@example.invalid',true)`,a+' cannot assign another client');
 await denied(`insert into storage.objects(bucket_id,name) values('studio-photos','${b}/00000000-0000-4000-8000-000000000012.webp')`,a+' cannot upload into other project');
 await sql(`insert into storage.objects(bucket_id,name) values('studio-photos','${a}/00000000-0000-4000-8000-000000000012.webp')`);
}
for(const [n,a] of [[2,'alpha'],[3,'bravo']]){
 await actor(n);await yes(`(select count(*)=1 and bool_and(name like '${a}/%') from storage.objects)`,a+' sees only own media');
}
await actor(3);
await denied(`select studio_portal('${ticket}',null,null)`,'forwarded ticket blocked for B',/No review access/);
await actor(0);
await denied(`select studio_portal('${ticket}',null,null)`,'forwarded ticket blocked for anonymous');
await denied('select * from studio_drafts','anonymous draft read blocked');
await actor(4);
await yes("not exists(select from studio_drafts) and studio_portal(null,'alpha',null)->>'slug'='alpha'",'reviewer sees snapshot only');
await denied("select studio_submit('alpha',gen_random_uuid())",'reviewer cannot submit',/Editor required/);
await actor(2);
await yes(`studio_portal('${ticket}',null,null)->>'slug'='alpha'`,'correct ticket with matching login');
await root();await exec('update studio_clients set valid_until=now()-interval \'1 minute\' where review_key is not null');
await actor(2);
await denied(`select studio_portal('${ticket}',null,null)`,'expired ticket rejected',/No review access/);
const initial=await rev('alpha');
await sql(`update studio_drafts set body='{"first":"Approved","projectName":"private","internal":"private"}',rev='${initial}' where slug='alpha'`);
const r=await rev('alpha');
ok(initial!==r,'revision reuse blocked');
await actor(1);
await yes('not '+release(r),'owner cannot release unsubmitted client changes');
await actor(2);
await yes(`studio_submit('alpha','${r}')`,'A submits current draft');
for (const n of [2,3,4,5,6]){
 await actor(n);await denied('select '+release(r),'no publish by '+['','owner','A','B','reviewer','admin','second super admin'][n]);
 await denied(`select netash_private.release_draft('alpha','${r}','${body}')`,'private routine denied for role '+n);
}
await root();
await sql('delete from netash_private.publisher');
await actor(1);
await denied('select '+release(r),'missing publisher fails closed');
await root();
await sql(`insert into netash_private.publisher(account) values('${id(1)}')`);
await denied(`insert into netash_private.publisher(account) values('${id(6)}')`,'no second publisher slot',/23505/);
await actor(6);
await denied("select studio_admins('grant','qa2@example.invalid')",'second super admin cannot promote a client');
await denied("update netash_private.publisher set account=auth.uid()",'second super admin cannot change owner');
await root();
await sql(`update auth.users set banned_until=now()+interval '1 day' where id='${id(1)}'`);
await actor(1);
await denied('select '+release(r),'suspended publisher blocked');
await root();
await sql(`update auth.users set banned_until=null where id='${id(1)}'`);
await sql(`update studio_access set is_super=false where account='${id(1)}'`);
await actor(1);
await denied('select '+release(r),'demoted publisher blocked');
await root();
await sql(`update studio_access set is_super=true where account='${id(1)}'`);
await actor(1);
await denied("update studio_live set body='{}'",'owner cannot skip approval using direct update');
await denied('select '+release(r,'{"first":"substitution"}'),'mismatched public copy blocked',/Preview mismatch/);
await yes('not exists(select from studio_live)','live remains empty before owner approval');
await yes(release(r),'designated owner approval publishes');
await yes('not '+release(r),'no replay');
await actor(5);
ok(!(await sql("delete from studio_live where slug='alpha' returning slug")).length,'other admin cannot unpublish');
await denied("insert into studio_domains(domain,slug) values('bravo.invalid','alpha')",'other admin cannot route a domain');
await actor(3);
await yes('not exists(select from studio_history) and not exists(select from studio_submissions) and not exists(select from studio_reviews)','B cannot list private publication or review records');
await actor(0);
await yes('not exists(select from storage.objects)','no unpublished media visible anonymously');
await yes(`(select body='${body}'::jsonb from studio_live where slug='alpha')`,'only approved public fields visible');
await actor(2);
await denied("update studio_live set body='{}' where slug='alpha'",'client cannot overwrite approved copy');
ok(!(await sql("delete from studio_live where slug='alpha' returning slug")).length,'client cannot unpublish');
await sql(`update studio_drafts set body='{"first":"next"}' where slug='alpha'`);
const next=await rev('alpha');
await sql(`select studio_submit('alpha','${next}')`);
await sql(`update studio_drafts set body='{"first":"later"}' where slug='alpha'`);
const later=await rev('alpha');
await actor(1);
await yes('not '+release(next),'stale approval blocked');
await yes('not '+release(later),'edited but unsubmitted revision blocked');
await yes(`(select body='${body}'::jsonb from studio_live where slug='alpha')`,'previous publication survives failed approval');
await sql("delete from studio_clients where email='qa2@example.invalid'");
await actor(2);
await yes("not exists(select from studio_drafts) and not exists(select from storage.objects)",'revocation removes draft and media access');
await denied("select studio_portal(null,'alpha',null)",'revocation removes review access',/No review access/);
await denied(`select studio_submit('alpha','${later}')`,'revoked editor cannot resubmit',/Editor required/);
await actor(1);
await yes('not '+release(later),'removing last editor cannot bypass submission');
await yes(`(select body='${body}'::jsonb from studio_live where slug='alpha')`,'last approved copy preserved after revocation');
await root();
await yes(`(select count(*)=1 and bool_and(actor='${id(1)}' and revision='${r}') from netash_private.security_events where site='alpha')`,'one audit record for exact owner and revision');
await yes("(select body='{}'::jsonb from studio_drafts where slug='bravo')",'B draft unchanged');
if(passed!==74)throw Error('Incomplete test matrix');
console.log('PASS',passed,'additional assertions', (await sql('select version() as v'))[0].v);
const {visual,doc}=await (await import('./publication-tests.mjs')).publicationTests(db);
if(!embedded) await (await import("./api-checks.mjs")).verifyApi(db,project,visual,doc);

} catch(e){console.error(e.message,e.where,e.position,e.detail);process.exitCode=1}
finally{if(embedded)await db.close();else await db.end()}
