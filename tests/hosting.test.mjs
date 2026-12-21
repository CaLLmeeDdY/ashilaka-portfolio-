import test from 'node:test'
import assert from 'node:assert/strict'
import handler from '../api/launch.js'
import {mobile,hostname,validHost} from '../src/hostnames.js'
test('normalise only a hostname and Kenyan mobile',()=>{
 assert.equal(hostname('https://DEMO.co.ke/'),'demo.co.ke')
 assert.equal(mobile('0712 345 678'),'254712345678')
 assert.equal(mobile('+254 112 345 678'),'254112345678')
 for(const d of ['co.ke','netash.co.ke','admin.netash.co.ke','a.vercel.app','test.co.ke/path','a@abc.com'])assert.equal(validHost(d),false)
})
test('owner-issued invoice, project checks, amount binding, STK, DNS and automatic mapping',async()=>{
 const domain='sample.co.ke',slug='sample',id='a17a00c1-916c-4b31-824b-b9c2fd19e14b'
 const prev=global.fetch
 Object.assign(process.env,{NETASH_VERCEL_TOKEN:'mock',NETASH_VERCEL_PROJECT:'mock',NETASH_DNS_ZONES:JSON.stringify({[domain]:'a'.repeat(32)}),NETASH_DNS_TOKEN:'mock',NETASH_MPESA_STK:'off',PAYSTACK_SECRET_KEY:'sk_test_synthetic',NETASH_HOSTING_INVOICES:'{}'})
 let owner=true,paid=false,ready=false,verified=false,writes=0,pushes=0,maps=0,old=[],offers=[]
 const reference='NS-'+id,consent={confirmed:true,phone:'0712345678',kes:1200,reference}
 global.fetch=async(url,opts)=>{
  const reply=(data,status=200)=>new Response(JSON.stringify(data),{status})
  if(url.includes('studio_access'))return reply(owner?[{}]:[])
  if(url.includes('studio_drafts'))return reply([{slug,domain}])
  if(url.includes('studio_live'))return reply([{slug}])
  if(url.includes('studio_domain_site'))return reply(null)
  if(url.includes('studio_domains')){if(opts.method==='POST')maps++;return reply([])}
  if(url.includes('studio_hosting_orders')){
    if(opts.method==='POST')offers.push({id,...JSON.parse(opts.body)})
    return reply(offers)
  }
  if(url.includes('/auth/v1/user'))return reply({email:'demo@example.invalid',email_confirmed_at:'date'})
  if(url.includes('/transaction/verify/'))return paid?reply({status:true,data:{amount:120000,reference,status:'success',currency:'KES',domain:'test'}}):reply({message:'Transaction reference not found'},404)
  if(url.endsWith('/charge')){
    const v=JSON.parse(opts.body)
    assert.equal(v.amount,120000);assert.equal(v.mobile_money.provider,'mpesa');assert.equal(v.mobile_money.phone,'+254710000000');pushes++
    return reply({status:true,data:{reference,status:'pay_offline'}})
  }
  if(url.includes('api.cloudflare.com')){
    if(opts.method==='POST'){writes++;assert.equal(JSON.parse(opts.body).content,'192.0.2.1');return reply({success:true})}
    return reply({success:true,result:old})
  }
  if(url.includes('/config?'))return reply({misconfigured:!ready,recommendedIPv4:[{rank:1,value:['192.0.2.1']}]})
  if(url.includes('api.vercel.com'))return reply({name:domain,verified})
  throw Error('Unexpected URL')
 }
 async function run(action,fields={}){
  const res={setHeader(){},status(code){this.code=code;return this},json(x){this.data=x}}
  await handler({method:'POST',headers:{authorization:'Bearer simulated'},body:{action,domain,slug,...fields}},res)
  return res
 }
 try{
  const offer={label:'Setup',kes:1200,test:true}
  owner=false;assert.equal((await run('offer',offer)).code,403)
  owner=true;assert.equal((await run('offer',offer)).code,200)
  assert.equal((await run('offer',offer)).code,409)
  owner=false
  assert.equal((await run('dns')).code,403)
  assert.equal((await run('simulate',{...consent,kes:1})).code,400)
  assert.equal((await run('simulate',{...consent,confirmed:false})).code,400)
  assert.equal((await run('stk',consent)).code,409)
  assert.equal((await run('status')).data.simulate,true)
  assert.equal((await run('simulate',consent)).code,200)
  paid=true;assert.equal((await run('status')).data.state,'test payment')
  assert.equal((await run('simulate',consent)).code,409);assert.equal(pushes,1)
  owner=true
  const expected={type:'A',value:'192.0.2.1'}
  assert.equal((await run('dns',{expected})).code,409)
  verified=true
  assert.equal((await run('connect')).data.ready,false);assert.equal(maps,0)
  old=[{name:domain,type:'A',content:'192.0.2.2'}]
  assert.match((await run('dns',{expected})).data.message,/Nothing overwritten/);assert.equal(writes,0)
  old=[{name:domain,type:'MX'}]
  assert.equal((await run('dns',{expected})).code,200);assert.equal(writes,1)
  ready=true
  assert.equal((await run('finish')).data.mapped,true);assert.equal(maps,1)
 }finally{global.fetch=prev}
})
test('M-Pesa live mode rejects simulation, test numbers, missing consent and disabled STK',async()=>{
 const before=global.fetch
 const slug='store',domain='owned.co.ke',id='98bb6655-3bdc-43be-bec4-c33d67a9db52',reference='NS-'+id
 Object.assign(process.env,{PAYSTACK_SECRET_KEY:'sk_live_fixture',NETASH_HOSTING_INVOICES:'{}',NETASH_MPESA_STK:'off'})
 let count=0
 global.fetch=async(url,opt)=>{
  const reply=(data,status=200)=>new Response(JSON.stringify(data),{status})
  if(url.includes('studio_access'))return reply([])
  if(url.includes('studio_drafts'))return reply([{slug,domain}])
  if(url.includes('studio_live'))return reply([{slug}])
  if(url.includes('studio_hosting_orders'))return reply([{id,slug,domain,kes:1500,sandbox:false}])
  if(url.includes('/transaction/verify/'))return reply({},404)
  if(url.endsWith('/auth/v1/user'))return reply({email:'example@example.invalid',email_confirmed_at:'yes'})
  if(url.endsWith('/charge')){
   const body=JSON.parse(opt.body)
   assert.deepEqual(body.mobile_money,{phone:'+254712345678',provider:'mpesa'})
   assert.equal(body.amount,150000)
   count++
   return reply({status:true,data:{reference,status:'pay_offline'}})
  }
  throw Error(url)
 }
 const run=async(action,fields={})=>{
  const res={setHeader(){},status(c){this.code=c;return this},json(){}}
  await handler({method:'POST',headers:{authorization:'Bearer fixture'},body:{action,reference,slug,kes:1500,confirmed:true,phone:'0712345678',...fields}},res)
  return res.code
 }
 try{
  assert.equal(await run('stk'),400)
  process.env.NETASH_MPESA_STK='enabled'
  assert.equal(await run('simulate'),409)
  assert.equal(await run('stk',{phone:'0710000000'}),400)
  assert.equal(await run('stk',{confirmed:false}),400)
  assert.equal(await run('stk',{kes:100}),400)
  assert.equal(count,0)
  assert.equal(await run('stk'),200)
  assert.equal(count,1)
 } finally {global.fetch=before}
})
