import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { generateKeyPairSync } from 'node:crypto'
import guides from './searchPages.js'
import handler, {origin,sitemap,pages,staticPaths} from './api/sitemap.js'
import {diff,run} from './notify-search.mjs'
const block={page:'field-tips',items:['a']}
const doc={blocks:[block,block,{...block,page:'hidden',hidden:true},{page:'empty',items:[]},
  {...block,page:'../admin'},{...block,page:'bad&path'}]}
test('only published visible pages and generated guides',()=>{
  assert.deepEqual([...pages(doc).keys()],['/pages/field-tips'])
  assert.equal(new Set(staticPaths).size,staticPaths.length)
  assert.ok(staticPaths.length>=6)
  assert.equal(sitemap(doc).split('<loc>').length,staticPaths.length+2)
  assert.deepEqual(diff({'/pages/old':1,'/':1},{'/':1,'/admin':2}),[origin+'/pages/old'])
  assert.equal(JSON.parse(readFileSync('vercel.json')).rewrites[0].destination,'/api/sitemap')
})
test('offline full run, retries, deduplication, new pages, outage and Google opt-in',async t=>{
  const cwd=process.cwd(),dir=mkdtempSync(tmpdir()+'/search-')
  const files={'/':readFileSync('index.html','utf8')}
  guides().generateBundle.call({emitFile:f=>{files['/'+f.fileName]=f.source}})
  const fs=await import('node:fs')
  fs.mkdirSync(dir+'/src')
  fs.writeFileSync(dir+'/src/App.jsx','test')
  process.chdir(dir)
  t.after(()=>{process.chdir(cwd);rmSync(dir,{recursive:true,force:true})})
  delete process.env.GSC_SERVICE_ACCOUNT_JSON
  delete process.env.GITHUB_STEP_SUMMARY
  let body={},fail=false,serverDown=false,submitted=[],google=0
  t.mock.method(globalThis,'fetch',async (url,opts={})=>{
    const {hostname,pathname}=new URL(url)
    if(hostname.endsWith('.supabase.co')){
      assert.ok(url.endsWith('/studio_live?select=body&slug=eq.netash'))
      return Response.json([{body}])
    }
    if(hostname==='www.bing.com'){
      if(fail)return new Response('',{status:429})
      submitted.push(JSON.parse(opts.body).urlList)
      return new Response('',{status:202})
    }
    if(hostname==='oauth2.googleapis.com')return Response.json({access_token:'fixture'})
    if(hostname==='www.googleapis.com'){assert.equal(opts.method,'PUT');google++;return new Response()}
    assert.equal(hostname,'netash.co.ke')
    if(pathname==='/sitemap.xml')return new Response(sitemap(body))
    if(pathname.endsWith('.txt'))return new Response(pathname.slice(1,-4))
    return new Response(files[pathname]??files['/'],{status:serverDown?503:200,headers:{'content-type':'text/html'}})
  })
  await run();await run()
  assert.equal(submitted.length,1)
  assert.deepEqual(submitted[0],staticPaths.map(x=>origin+x))
  body=doc; fail=true;await assert.rejects(run)
  fail=false;serverDown=true;await assert.rejects(run)
  serverDown=false;await run()
  assert.deepEqual(submitted[1],[origin+'/',origin+'/pages/field-tips'])
  assert.equal(google,0)
  process.env.GSC_SERVICE_ACCOUNT_JSON=JSON.stringify({client_email:'test@example.com',
    private_key:generateKeyPairSync('rsa',{modulusLength:2048}).privateKey.export({format:'pem',type:'pkcs8'})})
  await run();await run()
  assert.equal(google,1);assert.equal(submitted.length,2)
  let output
  await handler({method:'GET'},{setHeader(){},status(n){assert.equal(n,200);return this},end(s){output=s}})
  assert.equal(output,sitemap(doc))
})
