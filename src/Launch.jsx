import React, { useState, useEffect } from "react";
import { mobile } from "./hostnames";
export async function launch(token, slug, action, fields = {}) {
  const r = await fetch("/api/launch", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
    },
    body: JSON.stringify({ slug, action, ...fields }),
    signal: AbortSignal.timeout(24000),
  });
  const data = await r.json();
  if (!r.ok) throw Error(data.message);
  return data;
}
export default function Launch({token,slug,info,manager,domain,refresh}){
 const [phone,setPhone]=useState(''),[busy,lock]=useState(false),[note,say]=useState(''),[until,watch]=useState(0)
 const order=info?.order,state=info?.state
 const mismatch=order?.domain&&domain!==order.domain
 useEffect(()=>{
  if(!order||!['unpaid','pending','unconfirmed'].includes(state)||(!until&&state!=='pending'))return
  const limit=until||Date.now()+180000
  const t=setInterval(()=>{if(Date.now()>limit){clearInterval(t);watch(0);return}if(!document.hidden&&!busy)refresh()},12000)
  return ()=>clearInterval(t)
 },[order?.ref,state,until,busy,domain])
 useEffect(()=>{watch(0);say('');setPhone('')},[order?.ref])
 async function act(action,fields={}){
  if(busy)return
  const tab=action==='checkout'?window.open('about:blank','_blank'):null
  if(action==='checkout'&&!tab)return say('Allow a new tab for this optional checkout.')
  if(tab)tab.opener=null
  lock(true);say('')
  if(action==='stk'||tab)watch(Date.now()+180000)
  try{
   const result=await launch(token,slug,action,{reference:order?.ref,...fields})
   if(tab)tab.location.replace(result.url)
   say(result.message||'Finish checkout and return to check the result.')
   await refresh()
  }catch(e){tab?.close();say(e.message)}finally{lock(false)}
 }
 const number=mobile(phone)
 return <section><b>3　Payment to NETASH</b>
 {!info?<p>Checking payment status…</p>:!order?<><p>No payment requested. A NETASH invoice is separate from registration at the provider.</p>
 {manager&&(info.payments?domain?<details><summary>Prepare a client invoice</summary>
 <form onSubmit={e=>{
   e.preventDefault()
   const f=new FormData(e.currentTarget),kes=Number(f.get('kes')),label=String(f.get('label')).trim()
   if(confirm('Show a '+(info.test?'TEST':'LIVE')+' invoice for KSh '+kes+' to assigned editors for '+domain+'? No payment prompt will be sent.'))act('offer',{domain,kes,label,test:info.test})
 }}>
 <label>Agreed service and term<input name="label" maxLength="100" required minLength="2" placeholder="Domain setup · one year"/></label>
 <label>Full amount in KSh<input name="kes" type="number" required min="1" max="1000000"/></label>
 <button disabled={busy}>Issue {info.test?'test':'client'} invoice</button></form></details>:<p>Save a domain to issue a project invoice.</p>:<p>Paystack is not configured. Agree a payment method separately and record confirmed receipts in Business.</p>)}</>:<>
 <h3>{order.test?'TEST · ':''}KSh {order.kes.toLocaleString()} · {state}</h3>
 <p>{order.label} {order.domain&&'· '+order.domain}</p>
 <small>Reference {order.ref}</small>
 <p>One-time invoice. Payment does not register a name, change DNS or renew a domain. Confirm who will complete registration.</p>
 {mismatch&&<p>The invoice belongs to a different or unsaved domain. Confirm the address with Edwin before paying.</p>}
 {state==='unpaid'&&!mismatch&&!until&&<>
 {info.stk&&<><label>Your M-Pesa number<input type="tel" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="07… or 2547…"/></label>
 <button disabled={!number||busy} className="go" onClick={()=>{
   if(confirm('Send '+(order.test?'a TEST':'a LIVE')+' M-Pesa prompt to '+number+' for KSh '+order.kes+' payable to NETASH for '+order.label+'? Confirm this is your number.'))act('stk',{confirmed:true,phone:number,kes:order.kes})
 }}>{order.test?'Test M-Pesa prompt':'Pay by M-Pesa STK'}</button>
 <p>Approve only on your phone after checking the recipient and amount. Never enter your PIN in Studio.</p></>}
 <button disabled={busy} onClick={()=>{if(confirm('Open '+(order.test?'test':'live')+' Paystack checkout for KSh '+order.kes+' in a new tab?'))act('checkout')}}>Paystack checkout ↗</button>
 </>}
 {state==='paid'?<p>NETASH payment confirmed. Keep your reference and confirm registration with Edwin.</p>:state==='test payment'?<p>Sandbox payment only. No funds collected.</p>:<>
 {(until>0||state==='pending'||state==='unconfirmed')&&<p>Do not pay again. Check the transaction with Edwin if confirmation is delayed.</p>}
 <button disabled={busy} onClick={refresh}>Check payment</button></>}
 {manager&&order.domain&&['paid','test payment','unpaid'].includes(state)&&!until&&<button disabled={busy} onClick={()=>{if(confirm('Archive this invoice only after reconciling all attempts. This does not refund or cancel a provider transaction.'))act('retire')}}>Archive invoice</button>}
 </>}
 <p role="status">{busy?'Checking…':note}</p></section>
}
