import React,{useEffect,useState,useRef} from 'react'
import {createPortal} from 'react-dom'
import {FiLock,FiRefreshCw,FiPlus} from 'react-icons/fi'
import {api} from './store'
import './finance.css'

const rpc=(token,action,item={})=>api('/rest/v1/rpc/studio_finance',token,{action,item})
const money=c=>'KES '+(c/100).toLocaleString('en-KE',{minimumFractionDigits:2,maximumFractionDigits:2})
const total=rows=>rows.reduce((n,r)=>n+r.cents,0)
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Africa/Nairobi'})
const monthName=m=>new Date(m+'-01T00:00:00Z').toLocaleDateString('en-KE',{month:'short',year:'numeric',timeZone:'UTC'})
const labels={income:'Income',expense:'Expense',invoice:'Invoice'}
function balance(row,rows){
 const payments=rows.filter(r=>r.invoice===row.id&&!r.voided)
 const left=row.cents-total(payments)
 return {payments,left,status:!left?'Paid':row.due<today()?'Overdue':payments.length?'Part paid':'Unpaid'}
}
function Statement({row,rows,close}){
 const {payments,left,status}=balance(row,rows)
 return createPortal(<div className="nf-paper" role="dialog" aria-modal="true" aria-label="Invoice preview">
 <section><nav><button autoFocus onClick={close}>Close</button><button onClick={()=>window.print()}>Print / Save PDF</button></nav>
 <h2>NETASH</h2><p>netash.co.ke</p><h1>Invoice · {row.reference}</h1>
 <p>Issued {row.day} · Due {row.due}</p><h3>Bill to</h3><p>{row.party}</p>
 <hr/><p>{row.detail}</p><h3>Total {money(row.cents)}</h3>
 {payments.map(p=><p key={p.id}>{p.day} · {p.method} {p.reference} · Received {money(p.cents)}</p>)}
 <hr/><h2>Balance due {money(left)}</h2><p>{status}</p></section></div>,document.body)
}
function Editor({draft,rows,commit,cancel,busy}){
 const {kind,id,invoice}=draft
 const bill=kind==='invoice',voiding=kind==='void'
 const inv=rows.find(r=>r.id===invoice)
 const [method,setMethod]=useState('M-Pesa'),[day,date]=useState(today)
 const mp=method==='M-Pesa'
 function submit(e){
  e.preventDefault()
  const item=Object.fromEntries(new FormData(e.currentTarget))
  if(!voiding){
   item.cents=Math.round(Number(item.amount)*100)
   delete item.amount
   item.kind=kind
   if(invoice)item.invoice=invoice
  }
  commit(voiding?'void':'add',{...item,id})
 }
 return <form className="nf-box" autoComplete="off" onSubmit={submit}>
 <h2>{voiding?'Void entry':inv?'Payment · '+inv.reference+' · '+inv.party:'New '+labels[kind].toLowerCase()}</h2>
 <fieldset disabled={busy}>
 {voiding?<><p>{draft.summary} will stay in the audit history and be excluded from totals.</p>
 <label>Reason<input autoFocus required name="reason" maxLength={180}/></label></>:<>
 {!inv&&<label>{kind==='expense'?'Paid to':'Client / payer'}<input autoFocus required maxLength={120} name="party"/></label>}
 <label>{bill?'Invoice description':kind==='expense'?'Expense category / description':'Description'}<input required name="detail" maxLength={250} defaultValue={inv?'Payment for '+inv.reference:''}/></label>
 <label>Amount (KES)<input type="number" inputMode="decimal" min="0.01" step="0.01" max={inv?draft.left/100:9999999999.99} required name="amount" defaultValue={inv?draft.left/100:''}/></label>
 <label>{bill?'Issue date':'Date'}<input type="date" required name="day" value={day} min={inv?.day} max={today()} onChange={e=>date(e.target.value)}/></label>
 {bill?<label>Due date<input type="date" required name="due" min={day} defaultValue={today()}/></label>:
 <label>Method<select name="method" value={method} onChange={e=>setMethod(e.target.value)}>{['M-Pesa','Bank','Cash','Card'].map(m=><option key={m}>{m}</option>)}</select></label>}
 <label>{bill?'Invoice number':mp?'M-Pesa receipt (10 characters)':'Reference (optional)'}
 <input key={method} required={bill||mp} name="reference" maxLength={bill||!mp?50:10} pattern={!bill&&mp?'[a-zA-Z0-9]{10}':undefined} defaultValue={bill?'INV-'+id.slice(0,8).toUpperCase():''}/></label>
 </>}
 </fieldset>
 <div className="nf-line"><button type="submit" className="nf-go" disabled={busy}>{busy?'Saving…':voiding?'Confirm void':'Save '+labels[kind].toLowerCase()}</button><button type="button" disabled={busy} onClick={cancel}>Cancel</button></div>
 </form>
}
export default function Finance({token}){
 const [rows,setRows]=useState(null),[error,report]=useState(''),[busy,wait]=useState(false)
 const [draft,edit]=useState(null),[preview,show]=useState(null),[tick,reload]=useState(0)
 const [tab,select]=useState('Ledger'),[query,search]=useState(''),[month,period]=useState('')
 const [locked,lock]=useState(true)
 const serial=useRef(0),top=useRef()
 useEffect(()=>{
  async function refresh(){
   const number=++serial.current
   show(null)
   lock(true)
   if(document.hidden)return
   try{
    const data=await rpc(token,'list')
    if(!Array.isArray(data?.entries))throw Error()
    if(number===serial.current){setRows(data.entries);lock(false);report('')}
   }catch{if(number===serial.current){setRows(null);edit(null);report('Could not verify financial access. Retry or sign in again.')}}
  }
  refresh()
  document.addEventListener('visibilitychange',refresh)
  return ()=>{serial.current++;document.removeEventListener('visibilitychange',refresh)}
 },[token,tick])
 async function commit(action,item){
  if(busy||locked)return
  wait(true);report('')
  const n=serial.current
  try{
   const data=await rpc(token,action,item)
   if(n!==serial.current){edit(null);reload(v=>v+1);return}
   if(data.error){report(data.error);return}
   if(!Array.isArray(data.entries))throw Error()
   setRows(data.entries);edit(null);search('');period('')
   select(action==='void'?'Voided':item.kind==='invoice'||item.invoice?'Invoices':'Ledger')
  }catch{setRows(null);report('Save unconfirmed. Refresh and check your records before trying again.')}
  finally{wait(false)}
 }
 function begin(kind,options={}){
  edit({kind,id:crypto.randomUUID(),...options});report('')
  top.current?.scrollIntoView({block:'start'})
 }
 if(!rows)return <main className="board nf">{error?<div role="alert">{error} <button onClick={()=>{edit(null);report('');reload(v=>v+1)}}>Refresh</button></div>:<div role="status">Checking private ledger…</div>}</main>
 const live=rows.filter(r=>!r.voided)
 const cash=live.filter(r=>r.kind!=='invoice')
 const bills=live.filter(r=>r.kind==='invoice')
 const months=[...new Set([today().slice(0,7),...rows.map(r=>r.day.slice(0,7))])].sort().reverse()
 const within=r=>r.day.startsWith(month)
 const stats=m=>{
  const list=cash.filter(r=>r.day.startsWith(m))
  const income=total(list.filter(r=>r.kind==='income')),expense=total(list.filter(r=>r.kind==='expense'))
  return {income,expense,net:income-expense}
 }
 const {income,expense,net}=stats(month)
 const trend=months.filter(m=>!month||m<=month).slice(0,6).reverse().map(m=>({m,...stats(m)}))
 const scale=Math.max(1,...trend.flatMap(t=>[t.income,t.expense]))
 const refs=new Map(rows.map(r=>[r.id,r]))
 const list=(tab==='Voided'?rows.filter(r=>r.voided):tab==='Invoices'?bills:tab==='M-Pesa'?cash.filter(r=>r.method==='M-Pesa'):cash)
 .filter(r=>within(r)&&[r.party,r.detail,r.reference,r.method,r.kind,refs.get(r.invoice)?.reference].join(' ').toLowerCase().includes(query.toLowerCase().trim()))
 return <main className="board nf" ref={top} style={locked?{visibility:"hidden"}:undefined}>
 <header className="nf-line"><div><small><FiLock/> Owner only · Nairobi</small><h1>Financial</h1></div>
 {!draft&&<div className="nf-line"><button aria-label="Refresh ledger" onClick={()=>reload(v=>v+1)}><FiRefreshCw/></button>
 {Object.entries(labels).map(([k,label])=><button key={k} className={k==='invoice'?'nf-go':''} onClick={()=>begin(k)}><FiPlus/> {label}</button>)}</div>}</header>
 {draft&&<Editor key={draft.id} {...{draft,rows,commit,busy}} cancel={()=>{edit(null);report('')}}/>}
 {error&&<p role="alert">{error}</p>}
 <div className="nf-line"><h2>Cash flow</h2><select aria-label="Reporting month" value={month} onChange={e=>period(e.target.value)}><option value="">All dates</option>{months.map(m=><option key={m} value={m}>{monthName(m)}</option>)}</select></div>
 <div className="nf-grid">{[['Cash profit',net],['Income received',income],['Expenses paid',expense],['Outstanding · all dates',bills.reduce((s,b)=>s+balance(b,live).left,0)]].map(([title,n])=><div key={title}><small>{title}</small><strong>{money(n)}</strong></div>)}</div>
 <p>Profit is income received less expenses paid. Unpaid invoices are excluded. Record M-Pesa receipts manually.</p>
 <section className="nf-box"><div className="nf-line"><h2>Monthly profit</h2><small>🟢 Income　🟠 Expenses</small></div>
 {cash.length?trend.map(t=><div key={t.m} className="nf-trend"><span>{monthName(t.m)}</span><div><i style={{width:t.income/scale*100+'%'}}/><i style={{width:t.expense/scale*100+'%'}}/></div><b>{money(t.net)}</b></div>):<p>Record your first income or expense to see the monthly breakdown.</p>}</section>
 <div className="nf-line"><div className="nf-line">{['Ledger','Invoices','M-Pesa','Voided'].map(t=><button key={t} aria-pressed={tab===t} onClick={()=>{select(t);search('')}}>{t}</button>)}</div>
 <input type="search" placeholder="Find a client or receipt" aria-label="Find a client or receipt" value={query} onChange={e=>search(e.target.value)}/></div>
 {tab==='M-Pesa'&&<p>Matching receipts · In {money(total(list.filter(r=>r.kind==='income')))} · Out {money(total(list.filter(r=>r.kind==='expense')))}</p>}
 {tab==='Invoices'&&<p>Use Record payment here to link a receipt to an invoice. The month filters by issue date.</p>}
 {!list.length&&<p>No matching entries.</p>}
 {list.map(r=>{
 const bill=r.kind==='invoice',linked=refs.get(r.invoice)
 const {left,status,payments}=bill?balance(r,live):{payments:[]}
 return <article className="nf-line" key={r.id}><div><small>{r.day} · {labels[r.kind]} {r.method} {r.reference} {linked&&' · '+linked.reference}</small>
 <h3>{r.party}</h3><p>{r.detail}</p>
 {r.voided?<p>Voided · {r.reason}</p>:bill&&<p>{status} · Due {r.due} · {money(left)} remaining</p>}</div>
 <div><strong>{r.kind==='expense'?'− ':''}{money(r.cents)}</strong>
 {!draft&&!r.voided&&<div className="nf-line">
 {bill&&<button onClick={()=>show(r)}>View invoice</button>}
 {bill&&left>0&&<button onClick={()=>begin('income',{invoice:r.id,left})}>Record payment</button>}
 {!payments.length&&<button onClick={()=>begin('void',{id:r.id,summary:r.party+' · '+money(r.cents)})}>Void</button>}</div>}</div></article>
 })}
 {preview&&<Statement row={preview} rows={rows} close={()=>show(null)}/>}
 </main>
}
