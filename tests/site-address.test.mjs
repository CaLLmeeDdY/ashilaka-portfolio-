import test from 'node:test';
import assert from 'node:assert/strict';
import {siteName,pathFor,sitePath,subdomain,tenant} from '../src/siteAddress.js';
import {attachWildcard} from '../src/platformDomains.js';
test('short addresses, old links and inner pages point to the same published project',()=>{
  assert.equal(pathFor('netash'),'/');
  assert.equal(pathFor('mranwifi'),'/mranwifi');
  assert.deepEqual(sitePath('/sites/lake-hotel/about'),sitePath('/lake-hotel/about'));
  assert.equal(sitePath('/mranwifi').slug,'mranwifi');
  assert.equal(sitePath('/lake-hotel/about').page,'about');
  assert.equal(subdomain('mranwifi'),'https://mranwifi.netash.co.ke');
  assert.equal(tenant('mranwifi.netash.co.ke'),'mranwifi');
});
test('reserved routes, administrative URLs and unrelated domains stay isolated',()=>{
  for(const s of ['netash','www','admin','client','api','sites','pages','assets','iphone','mail','-xx','abc-','a','a/b','xn--xyz','x.y','a'.repeat(50)]){
    assert.equal(siteName(s),false);
    assert.equal(tenant(s+'.netash.co.ke'),null);
  }
  for(const p of ['/pages/about','/api/launch','/admin','/client','/iphone/app','/mranwifi/a/b'])assert.equal(sitePath(p),null);
  for(const h of ['a.b.netash.co.ke','shop.netash.co.ke.example.org','netash.co.ke'])assert.equal(tenant(h),null);
});
test('wildcard attaches only on 404, never changes an existing redirect',async()=>{
 for(const status of [404,200,403]){
  const changes=[];
  const result=await attachWildcard({project:'main',call:async(url,key,body)=>{
    if(body)changes.push(body);
    return {ok:!!body||status===200,status,data:{name:'*.netash.co.ke',redirect:!body?'other':null,verified:true}};
  }});
  assert.deepEqual(changes,status===404?[{name:'*.netash.co.ke'}]:[]);
  assert.equal(!!result.error,status!==404);
 }
});
import handler from '../api/launch.js';
test('wildcard needs owner, provider config and exact explicit confirmation',async()=>{
 const original=global.fetch;
 const prev=process.env.NETASH_VERCEL_TOKEN;
 process.env.NETASH_VERCEL_TOKEN='mock';
 process.env.NETASH_VERCEL_PROJECT='mock';
 let owner=false,writes=0;
 global.fetch=async(url,opts)=>{
   const ok=(v)=>new Response(JSON.stringify(v));
   if(url.includes('studio_access'))return ok(owner?[{}]:[]);
   if(url.includes('studio_drafts')||url.includes('studio_live'))return ok([{}]);
   if(url.startsWith('https://api.vercel.com/v9/'))return new Response('{}',{status:404});
   if(url.startsWith('https://api.vercel.com/v10/')){writes++;assert.equal(JSON.parse(opts.body).name,'*.netash.co.ke');return ok({name:'*.netash.co.ke'});}
   throw Error('unexpected request');
 };
 try{
  for(const [isOwner,confirm,code] of [[false,'*.netash.co.ke',403],[true,'other.co.ke',403],[true,'*.netash.co.ke',200]]){
   owner=isOwner;
   const res={setHeader(){},status(c){this.code=c;return this},json(){}};
   await handler({method:'POST',headers:{authorization:'Bearer fake'},body:{action:'wildcard',slug:'sample',confirm}},res);
   assert.equal(res.code,code);
  }
  assert.equal(writes,1);
 } finally { global.fetch=original; delete process.env.NETASH_VERCEL_PROJECT; if(prev===undefined) delete process.env.NETASH_VERCEL_TOKEN;else process.env.NETASH_VERCEL_TOKEN=prev; }
});
