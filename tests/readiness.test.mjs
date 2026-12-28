import test from 'node:test'
import assert from 'node:assert/strict'
import {bounded} from '../src/bounded.js'
import session from '../api/session.js'
import {reserve} from '../server/guard.js'
test('no signup, role injection or password delivery when throttled',async t=>{
  process.env.NETASH_STAGE_SERVICE_KEY='fixture'
  let allowed=true, calls=0
  t.mock.method(global,'fetch',async url=>{
    if(url.endsWith('/netash_limit')) return Response.json(allowed)
    calls++
    assert.ok(url.endsWith('/token?grant_type=password'))
    return Response.json({access_token:'fake',user:{id:'test'},refresh_token:'omitted'})
  })
  const login=async body=>{
    const res={setHeader(){},status(n){this.code=n;return this},json(v){this.data=v}}
    await session({headers:{'content-type':'application/json'},method:'POST',socket:{remoteAddress:'127.0.0.1'},body},res)
    return res
  }
  const body={email:'demo@example.invalid',password:'fixture'}
  assert.equal((await login({...body,action:'signup'})).code,400)
  assert.equal((await login({...body,role:'admin'})).code,400)
  assert.equal((await login({...body,password:'x'.repeat(17000)})).code,413)
  assert.deepEqual((await login(body)).data,{access_token:'fake',user:{id:'test'}})
  allowed=false
  assert.equal((await login(body)).code,429)
  assert.equal(calls,1)
})
test('uncertain reservation stops checkout, never retries writes', async t=>{
  let calls=0
  t.mock.method(global,'fetch',async()=>{calls++;throw new TypeError('timeout')})
  await assert.rejects(reserve('NS-12345678',10000,false))
  await assert.rejects(reserve('NS-12345678',10000,true))
  assert.equal(calls,1)
  await assert.rejects(bounded('https://test.invalid',{method:'POST'}))
  assert.equal(calls,2)
})
test('reads back off twice and leave Retry-After intact',async t=>{
  const waits=[]
  t.mock.method(global,'fetch',async()=>new Response(null,{status:503}))
  await bounded('https://test.invalid',{},n=>waits.push(n))
  assert.ok(waits.length===2 && waits[0]>=200 && waits[1]>=400)
  global.fetch=async()=>new Response(null,{status:503,headers:{'retry-after':'10'}})
  await bounded('https://test.invalid',{},()=>assert.fail())
})

import {reviewPages} from '../src/pages.js'
test('review batches preserve stale draft detection across page boundaries',async()=>{
  const rows=Array.from({length:51},(_,i)=>({slug:'s'+(100+i)}))
  const result=await reviewPages(async path=>{
    assert.match(path,/limit=50/)
    return path.endsWith('offset=50')?rows.slice(50):rows.slice(0,50)
  },'fixture')
  assert.equal(result.length,51)
  assert.equal(result[50].slug,'s150')
})
for (const count of [100,500,1000]) {
  test('mock sign-in burst with '+count+' independent sessions',async t=>{
    process.env.NETASH_STAGE_SERVICE_KEY='fixture'
    const buckets=new Set()
    t.mock.method(global,'fetch',async (url,opts)=>{
      const input=JSON.parse(opts.body)
      if(url.endsWith('/netash_limit')){
        buckets.add(input.bucket)
        return Response.json(true)
      }
      assert.ok(url.endsWith('/token?grant_type=password'))
      return Response.json({access_token:'fixture',user:{id:input.email}})
    })
    await Promise.all(Array.from({length:count},async (_,i)=>{
      const email='user'+i+'@example.invalid'
      const res={setHeader(){},status(n){this.code=n;return this},json(v){this.data=v}}
      await session({headers:{'content-type':'application/json'},method:'POST',
        socket:{remoteAddress:'2001:db8::'+(i+1).toString(16)},body:{email,password:'fixture'}},res)
      assert.equal(res.code,200)
      assert.equal(res.data.user.id,email)
    }))
    assert.equal(buckets.size,count)
  })
}
