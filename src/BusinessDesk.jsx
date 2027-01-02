import React,{useEffect,useMemo,useState} from 'react'
import {api} from './store'
import {offers,cents,money,paid,balance,ref,status,due,recordPayment,documentText,today} from './ledger'
function saveFile(file,contents,type){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([contents],{type}))
 a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function calendar(r){
 const uid=r.id+'@netash.co.ke',start=r.body.next.replaceAll('-','')
 const stamp=new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'
 saveFile('NETASH-'+ref(r)+'.ics',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//NETASH//Studio//EN','BEGIN:VEVENT','UID:'+uid,'DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+start,'SUMMARY:NETASH follow-up '+ref(r),'URL:https://netash.co.ke/admin','BEGIN:VALARM','TRIGGER:-PT12H','ACTION:DISPLAY','DESCRIPTION:Review NETASH follow-up','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n'),'text/calendar')
}
function fresh(){
 return {name:'',email:'',phone:'',site:'',service:offers[0][0],price:'7500',currency:'KES',scope:offers[0][3],terms:'One revision. Hosting, domain, travel and materials excluded unless agreed separately.',pct:50,stage:'Quote',created:today(),next:today(2),payments:[]}
}
export default function BusinessDesk({token,sites,close}){
 const [marketing,showAds]=useState(false),[campaign,setCampaign]=useState(''),[rows,setRows]=useState([]),[clients,setClients]=useState([]),[active,select]=useState(''),[form,edit]=useState(null),[msg,say]=useState(''),[busy,lock]=useState(false),[filter,filterBy]=useState('All'),[search,find]=useState(''),[currency,unit]=useState('KES'),[provider,setProvider]=useState(null),[remind,compose]=useState(false),[date,setDate]=useState(today(7)),[ready,setReady]=useState(false)
 const r=rows.find(v=>v.id===active),b=r?.body
 const units=rows.filter(x=>x.body.currency===currency)
 const total=f=>money(currency,units.reduce((v,x)=>v+f(x.body),0))
 const [settled,settle]=useState('')
 useEffect(()=>{
   if(!search){settle('');return}
   const timer=setTimeout(()=>settle(search),160)
   return ()=>clearTimeout(timer)
 },[search])
 const shown=useMemo(()=>rows.filter(({body:v,id})=>(filter==='All'||(filter==='Due'?due(v):status(v)===filter))&&[v.name,v.email,v.service,v.site,id].join(' ').toLowerCase().includes(settled.trim().toLowerCase())).sort((a,b)=>Number(due(b.body))-Number(due(a.body))||a.body.next.localeCompare(b.body.next)),[rows,filter,settled])
 const patch=k=>e=>edit({...form,[k]:e.target.value})
 function open(id){window.scrollTo(0,0);select(id);edit(null);say('');compose(false);setDate(today(7))}
 async function run(fn){
  if(busy)return
  lock(true);say('')
  try{await fn()}catch(err){say(err.message)}finally{lock(false)}
 }
 async function gateway(action){
  const resp=await fetch('/api/business',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action,id:r?.id,rev:r?.rev}),signal:AbortSignal.timeout(18000)})
  const data=await resp.json()
  if(!resp.ok)throw Error(data.message||'Provider unavailable.')
  if(action==='status')return setProvider(data)
  if(data.row)accept(data.row)
  say(data.message|| (action==='start'?'Payment link created. Review before sharing.':'Payment verified and recorded.'))
 }
 // Reconcile only the invoice the owner has opened. Do not poll in the background.
 useEffect(()=>{
  if (!b?.link || b.link.test) return
  const timer=setInterval(()=>{
   if(!document.hidden&&!busy)run(()=>gateway('verify'))
  },45000)
  return ()=>clearInterval(timer)
 },[r?.id,r?.rev,busy])
 function load(){run(async()=>{
   const list=[]
   for(let offset=0;;offset+=250){
    const page=await api('business?select=*&order=created.desc,id&limit=250&offset='+offset,token)
    list.push(...page)
    if(page.length<250)break
   }
   setRows(list);setReady(true)
   try{setClients(await api('clients?select=slug,email,client_name&order=client_name',token))}catch{say('Client directory unavailable. Enter contact details manually.')}
   try{await gateway('status')}catch{setProvider(null)}
 })}
 useEffect(load,[token])
 function accept(row){
  setRows(old=>[row,...old.filter(x=>x.id!==row.id)])
  open(row.id)
 }
 async function store(body){
   const [record]=r?await api('business?id=eq.'+r.id+'&rev=eq.'+r.rev,token,{body,rev:crypto.randomUUID()},'PATCH'):await api('business',token,{body})
   if(!record)throw Error('Record changed in another session. Refresh before trying again.')
   accept(record);say('Saved privately.')
 }
 function submit(e){
  e.preventDefault()
  run(async()=>{
   const {price,...v}=form
   if(!v.name.trim()||!v.service.trim()||!v.scope.trim()||!cents(price))throw Error('Check customer, service, description and amount.')
   await store({...v,total:cents(price),pct:Number(v.pct)})
  })
 }
 const text=r?documentText(r):''
 const note=b?('Hi '+b.name+', '+(b.stage==='Invoice'?balance(b)?'a reminder about invoice I-'+ref(r)+' for '+b.service+'. The outstanding balance is '+money(b.currency,balance(b))+' due '+b.due+'. Please let me know if you have any questions.':'thank you for your payment for '+b.service+'. Your balance is zero.':'would you like to discuss the '+b.service+' proposal or agree on a start date?')+' — Edwin, NETASH'):''
 const message=remind?note:text
 const phone=b?.phone?.replace(/\D/g,'').replace(/^0(?=[17]\d{8}$)/,'254')
 function duplicate(){
  const {link,issued,due:deadline,total,...v}=b
  open('');edit({...v,stage:'Quote',payments:[],created:today(),next:today(2),price:String(total/100)})
 }
 return <div className="board biz">
 <div className="projects-head"><div><small>PRIVATE　 /　 OWNER ONLY</small><h1>Business dashboard</h1></div>
 <div className="quick">{(r||form)&&<button onClick={()=>open('')} disabled={busy}>← All records</button>}<button onClick={close}>Studio overview</button></div></div>
 <div role="status" className="biz-message">{msg||(busy?'Working…':'')}</div>
 <fieldset disabled={busy}>
 {!form&&!b&&<>
 <div className="quick"><button className="go" disabled={!ready} onClick={()=>(window.scrollTo(0,0),edit(fresh()))}>＋ New quote</button><button onClick={load}>Refresh</button><button type="button" aria-pressed={marketing} onClick={()=>showAds(!marketing)}>Marketing</button><button disabled={!rows.length} onClick={()=>saveFile('NETASH-business-'+today()+'.json',JSON.stringify(rows,null,2),'application/json')}>Export private records</button><select aria-label="Currency for totals" value={currency} onChange={e=>unit(e.target.value)}><option>KES</option><option>USD</option></select></div>
 {marketing&&<section className="box adverts"><h2>Promote a service</h2><p>Pick an offer and edit your post. The link opens a new enquiry in WhatsApp. No customer details are included.</p>
 <div className="quick">{[['Business websites','Do your customers keep asking for prices and directions? I create mobile websites with your services, photos and a direct WhatsApp button. Ask Edwin at NETASH for a private preview.'],['Portfolios','Show clients your best work in one link. I build personal portfolios with a project gallery, profile and direct enquiries.'],['Wi-Fi support','Does Wi-Fi drop out in part of your home or office? Book a Wi-Fi consultation with Edwin at NETASH.']].map(([key,copy])=><button key={key} onClick={()=>setCampaign(copy+'\n\nhttps://netash.co.ke/#projects\nhttps://wa.me/254769058951?text='+encodeURIComponent('Hi Edwin, please quote me for '+key.toLowerCase()+'.'))}>{key}</button>)}</div>
 <label>Post draft<textarea rows="6" value={campaign} onChange={e=>setCampaign(e.target.value)}/></label>
 <button disabled={!campaign.trim()} onClick={()=>navigator.clipboard.writeText(campaign).then(()=>say('Post copied.')).catch(()=>say('Select the text to copy.'))}>Copy post</button> <button disabled={!campaign.trim()} onClick={()=>saveFile('NETASH-post.txt',campaign,'text/plain')}>Download text</button></section>}
 <div className="metrics"><div><strong>{total(paid)}</strong>Received · {currency}</div><div><strong>{total(v=>v.stage==='Invoice'?balance(v):0)}</strong>Outstanding · {currency}</div><div><strong>{rows.filter(x=>due(x.body)).length}</strong>Follow-ups due · all currencies</div></div>
 <div className="projects-head"><h2>Client records</h2><input type="search" aria-label="Search records" placeholder="Name, service or project" value={search} onChange={e=>find(e.target.value)}/></div>
 <div className="quick">{['All','Due','Enquiry','Quote','Invoice','Part paid','Overdue','Paid','Closed'].map(k=><button key={k} aria-pressed={filter===k} onClick={()=>filterBy(k)}>{k}</button>)}</div>
 <div className="records">{shown.map(x=><button className="bill-row" key={x.id} onClick={()=>open(x.id)}><div><b>{x.body.name}</b><small>{x.body.service} · {ref(x)}</small></div><div>{status(x.body)}<small>{due(x.body)?'Follow up now':x.body.next||'No reminder'}</small></div><b>{money(x.body.currency,x.body.total)} ↗</b></button>)}</div>
 {ready&&!shown.length&&<p>{rows.length?'No matching records.':'Start with a new quote. Choose an assigned client or enter a new lead. Prices are editable examples.'}</p>}
 <p>Totals are separated by currency. Follow-ups use Nairobi dates. Calendar reminders require import. Email and WhatsApp open drafts for you to send.</p></>}
 {form&&<form className="box personal" onSubmit={submit}><h2>{r?'Edit record':'New business record'}</h2>
 {clients.length>0&&<label>Use a Studio contact<select defaultValue="" onChange={e=>{const x=clients[e.target.value];if(x)edit({...form,name:x.client_name,email:x.email,site:x.slug,phone:''})}}><option value="">Enter manually</option>{clients.map((x,i)=><option key={i} value={i}>{x.client_name} · {x.slug}</option>)}</select></label>}
 <div className="duo">{[['name','Customer','text'],['email','Email','email'],['phone','WhatsApp with country code','tel']].map(([k,label,type])=><label key={k}>{label}<input type={type} required={k==='name'} maxLength={120} value={form[k]} onChange={patch(k)}/></label>)}
 <label>Project<select value={form.site} onChange={patch('site')}><option value="">Independent enquiry</option>{sites.map(x=><option key={x}>{x}</option>)}</select></label></div>
 <label>Suggested packages · editable<select defaultValue="" onChange={e=>{const o=offers[e.target.value];if(o)edit({...form,service:o[0],price:String(o[form.currency==='USD'?2:1]||''),scope:o[3]})}}><option value="">Choose to replace price and scope</option>{offers.map((o,i)=><option value={i} key={i}>{o[0]}</option>)}</select></label>
 <label>Service<input required maxLength={100} value={form.service} onChange={patch('service')}/></label>
 <label>Included work<textarea required rows="3" maxLength={1800} value={form.scope} onChange={patch('scope')}/></label>
 <label>Delivery and terms<textarea maxLength={900} value={form.terms} onChange={patch('terms')}/></label>
 <div className="duo"><label>Currency<select value={form.currency} onChange={e=>edit({...form,currency:e.target.value,price:''})}><option>KES</option><option>USD</option></select></label>
 <label>Price<input required type="number" min=".01" max="99999999.99" step=".01" value={form.price} onChange={patch('price')}/></label>
 <label>Deposit %<input required min="0" max="100" type="number" value={form.pct} onChange={patch('pct')}/></label>
 <label>Follow-up date<input required type="date" value={form.next} onChange={patch('next')}/></label>
 <label>Stage<select value={form.stage} onChange={patch('stage')}><option>Enquiry</option><option>Quote</option></select></label>
 <p>Deposit<br/><b>{money(form.currency,Math.round(cents(form.price)*form.pct/100))}</b></p></div>
 <button className="go">Save record</button> <button type="button" onClick={()=>edit(null)}>Cancel</button></form>}
 {b&&!form&&<div className="ledger-grid"><section className="box"><div className="quick"><button aria-pressed={!remind} onClick={()=>compose(false)}>Document</button><button aria-pressed={remind} onClick={()=>compose(true)}>Follow-up draft</button></div>
 <div className="bill-paper">{message}</div>
 <div className="quick"><button onClick={()=>navigator.clipboard.writeText(message).then(()=>say('Copied.')).catch(()=>say('Select the document text to copy.'))}>Copy</button>
 <button onClick={()=>window.print()}>Print / PDF</button>
 {/^\d{8,15}$/.test(phone||'')&&<a target="_blank" rel="noreferrer" href={'https://wa.me/'+phone+'?text='+encodeURIComponent(message)}>WhatsApp ↗</a>}
 {b.email&&<a href={'mailto:'+encodeURIComponent(b.email)+'?subject='+encodeURIComponent('NETASH '+ref(r))+'&body='+encodeURIComponent(message)}>Email ↗</a>}</div>
 <p>Review the recipient before sending. Never put passwords, PINs or card details in a record.</p></section>
 <section className="box"><small>{status(b).toUpperCase()}　 /　 {b.site||'INDEPENDENT'}</small><h2>{b.name}</h2>
 {b.stage==='Invoice'?<>
 <h3>{money(b.currency,balance(b))} outstanding</h3>
 {b.payments.map(p=><p key={p.ref}>{p.date} · {p.method} · {p.ref}<br/>{money(b.currency,p.amount)}</p>)}
 {balance(b)>0&&!b.link&&<form key={b.payments.length} onSubmit={e=>{
 e.preventDefault();const data=Object.fromEntries(new FormData(e.target));run(async()=>{
 const p={...data,amount:cents(data.amount),ref:data.ref.trim()}
 if(rows.some(z=>z.body.payments.some(v=>v.ref.toLowerCase()===p.ref.toLowerCase())))throw Error('Reference already recorded.')
 const next=recordPayment(b,p)
 if(confirm('Record confirmed receipt of '+money(b.currency,p.amount)+'? This changes your totals.'))await store(next)
 })}}><label>Amount received<input name="amount" type="number" step=".01" required min=".01" max={balance(b)/100}/></label><label>Method<select name="method"><option>M-Pesa</option><option>Bank</option><option>Cash</option><option>Other</option></select></label>
 <label>Unique receipt reference<input required name="ref" maxLength={85}/></label><label>Received on<input required type="date" name="date" max={today()} defaultValue={today()}/></label><button className="go">Record confirmed payment</button></form>}
 {b.link?<><p>{b.link.test?'Sandbox only. Do not send to a customer.':'Paystack link active. Checks every 45 seconds while open. Reconcile before taking another payment.'}</p><button onClick={()=>run(()=>gateway('verify'))}>Verify payment</button>
 {b.link.test&&<button onClick={()=>run(()=>store({...b,link:null}))}>Clear test checkout</button>}</>:balance(b)>0&&<p>{provider?.configured&&b.currency==='KES'&&b.email?<button onClick={()=>{if(confirm('Create '+(provider.test?'sandbox':'live')+' checkout for the outstanding balance and share the customer email with Paystack? Manual recording pauses while it is pending.'))run(()=>gateway('start'))}}>Create {provider.test?'test':'live'} Paystack link</button>:'Online checkout needs Paystack configuration, a KES invoice and customer email. Manual receipts remain available.'}</p>}
 </>:b.stage!=='Closed'&&<>
 <button onClick={()=>edit({...b,price:String(b.total/100)})}>Edit record</button>
 {b.stage==='Enquiry'?<button className="go" onClick={()=>run(()=>store({...b,stage:'Quote',issued:today()}))}>Make quote</button>:<>
 <label>Invoice due<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label>
 <button className="go" disabled={!date} onClick={()=>{if(confirm('Convert accepted quote to invoice? Scope and price will be locked.'))run(()=>store({...b,stage:'Invoice',issued:today(),due:date,next:date}))}}>Convert to invoice</button></>}
 <button onClick={()=>run(()=>store({...b,stage:'Closed',next:''}))}>Close lead</button></>}
 {b.next&&<><h3>Follow up · {b.next}</h3><div className="quick"><button onClick={()=>calendar(r)}>Add to calendar</button><button onClick={()=>run(()=>store({...b,next:today(3)}))}>In 3 days</button></div>
 <form onSubmit={e=>{e.preventDefault();const next=e.target.elements.next.value;run(()=>store({...b,next}))}}><label>Change reminder<input type="date" name="next" required key={b.next} defaultValue={b.next}/></label><button>Set reminder</button></form></>}
 <hr/><button onClick={duplicate}>Reuse as new quote</button></section></div>}
 </fieldset></div>
}
