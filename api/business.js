import {guard,reserve,rpc} from '../server/guard.js'
import {api} from '../src/store.js'
import {balance,recordPayment,today} from '../src/ledger.js'
import {randomUUID} from 'node:crypto'
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 const fail=(message,code=400)=>res.status(code).json({message})
 const token=req.headers.authorization?.match(/^Bearer (.+)$/)?.[1]
 if(req.method!=='POST'||!token)return fail('Owner login required.',401)
  if (!(await guard(req,res,'payments'))) return;
 const {action,id,rev}=req.body||{}
 try{
  if(!(await api('access?select=account',token)).length)return fail('Owner only.',403)
  const key=process.env.PAYSTACK_SECRET_KEY
  const configured=/^sk_(test|live)_/.test(key||''),test=key?.startsWith('sk_test_')
  if(action==='status')return res.status(200).json({configured,test})
  if(!configured||!['start','verify'].includes(action)||!/^[-a-f0-9]{36}$/.test(id)||!/^[-a-f0-9]{36}$/.test(rev))return fail('Checkout unavailable.')
  const path='business?id=eq.'+id+'&rev=eq.'+rev
  const [row]=await api(path,token)
  if(!row)return fail('Record changed. Refresh and retry.',409)
  const b=row.body,amount=balance(b)
  if(b.stage!=='Invoice'||b.currency!=='KES'||amount<1||!Number.isSafeInteger(amount)||!b.email)return fail('Use an unpaid KES invoice with customer email.')
  async function write(body){
   const [result]=await api(path,token,{body,rev:randomUUID()},'PATCH')
   if(!result)throw Error()
   return result
  }
  const start=action==='start',reference=start?'NET-'+id+'-'+rev:b.link?.reference
  if(start&&b.link)return fail('Already issued.')
  if(!reference?.startsWith('NET-'+id+'-')||!/^NET-[a-f0-9-]{73}$/.test(reference))return fail('Check payment reference.')
  if(!start&&(b.link.test!==test||b.link.amount!==amount))return fail('Payment environment or amount changed. Reconcile manually.')
  if(start && !(await reserve(reference,amount,test)))return fail('Check payment status.',409)
  const response=await fetch('https://api.paystack.co/transaction/'+(start?'initialize':'verify/'+reference),{
   method:start?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(10000),
   headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
   body:start?JSON.stringify({email:b.email,amount,currency:'KES',reference}):undefined
  })
  const j=await response.json(),d=j.data
  if(!response.ok||j.status!==true||d?.reference!==reference)return fail('Provider response unconfirmed. Reconcile before retrying.')
  if(start){
   if(!/^https:\/\/checkout\.paystack\.com\/[a-zA-Z0-9_-]+$/.test(d.authorization_url))return fail('Invalid checkout URL.')
   return res.status(200).json({row:await write({...b,link:{reference,amount,test,url:d.authorization_url}})})
  }
  if(d.amount!==amount||d.currency!=='KES'||d.domain!==(test?'test':'live')||d.customer?.email?.toLowerCase()!==b.email.toLowerCase())return fail('Payment mismatch. No receipt recorded.')
  if(test && d.status==='success' && await rpc('receipt',{receipt_ref:reference,amount})!==true)return fail('Review receipt status.',409)
  if(d.status!=='success'||test)return res.status(200).json({message:test?'Sandbox · '+d.status+' · no revenue recorded':'Payment not confirmed · '+d.status})
  const next=recordPayment(b,{ref:reference,amount,date:today(),method:'Paystack'})
  delete next.link
  return res.status(200).json({row:await write(next)})
 }catch{return fail('Unable to confirm. Refresh and check the provider before retrying.',502)}
}


