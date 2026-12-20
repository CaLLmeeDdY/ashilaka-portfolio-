import test from 'node:test'
import assert from 'node:assert/strict'
import handler from '../api/business.js'
import {cents,balance,recordPayment,paid,status,due,today} from '../src/ledger.js'
import {randomUUID} from 'node:crypto'
const order={name:'Demo',email:'demo@example.invalid',stage:'Invoice',payments:[],currency:'KES',total:750000,next:today(-1),due:today(1)}
test('partial receipts, duplicate protection, arrears and closing reminders',()=>{
 assert.equal(cents('100.05'),10005)
 assert.equal(cents('1.234'),0)
 assert.equal(due(order),true)
 const p={amount:300000,ref:'test-1'}
 const b=recordPayment(order,p)
 assert.equal(balance(b),450000);assert.equal(paid(b),300000);assert.equal(status(b),'Part paid')
 assert.throws(()=>recordPayment(b,p))
 assert.throws(()=>recordPayment(b,{amount:450001,ref:'test-2'}))
 assert.equal(status({...b,due:today(-2)}),'Overdue')
 const settled=recordPayment(b,{amount:450000,ref:'test-2'})
 assert.equal(status(settled),'Paid');assert.equal(due(settled),false)
})
test('owner only, server price, verified KES, sandbox isolation, stale update',async()=>{
 const prev=global.fetch,secret=process.env.PAYSTACK_SECRET_KEY
 let owner=false,mode='test',wrong=false,tx=0
 let row={id:randomUUID(),rev:randomUUID(),body:order}
 function response(data){return new Response(JSON.stringify(data),{status:200})}
 global.fetch=async(u,o)=>{
  if(u.includes('studio_access?'))return response(owner?[{}]:[])
  if(u.includes('studio_business?')){
   if(!u.includes(row.rev))return response([])
   if(o.method==='PATCH')row={...row,...JSON.parse(o.body)}
   return response([row])
  }
  tx++
  if(u.includes('/initialize')){
   const payload=JSON.parse(o.body)
   assert.equal(payload.amount,750000)
   return response({status:true,data:{reference:payload.reference,authorization_url:'https://checkout.paystack.com/test'}})
  }
  if(u.includes('/verify/'))return response({status:true,data:{reference:row.body.link.reference,domain:mode,status:'success',amount:wrong?100:750000,currency:'KES',customer:{email:order.email}}})
  throw Error()
 }
 async function call(action,rev=row.rev){
  const res={setHeader(){},status(code){this.code=code;return this},json(data){this.data=data}}
  await handler({headers:{authorization:'Bearer synthetic'},method:'POST',body:{action,id:row.id,rev,amount:1}},res)
  return res
 }
 try{
  process.env.PAYSTACK_SECRET_KEY='sk_test_fake'
  assert.equal((await call('start')).code,403);assert.equal(tx,0)
  owner=true
  assert.equal((await call('start')).code,200)
  assert.equal((await call('start')).code,400)
  await call('verify');assert.equal(paid(row.body),0)
  mode='live';process.env.PAYSTACK_SECRET_KEY='sk_live_fake'
  assert.equal((await call('verify')).code,400)
  row={id:randomUUID(),rev:randomUUID(),body:order}
  assert.equal((await call('start')).code,200)
  wrong=true;assert.equal((await call('verify')).code,400);assert.equal(paid(row.body),0)
  wrong=false;const rev=row.rev
  assert.equal((await call('verify')).code,200)
  assert.equal((await call('verify',rev)).code,409);assert.equal(row.body.payments.length,1)
 }finally{global.fetch=prev;if(secret===undefined)delete process.env.PAYSTACK_SECRET_KEY;else process.env.PAYSTACK_SECRET_KEY=secret}
})
