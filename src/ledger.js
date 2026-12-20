export const offers=[
 ['One-page website',7500,120,'Mobile-friendly page, up to five sections, WhatsApp contact, one revision and private preview. Client provides text and photos.'],
 ['Portfolio',6000,95,'Personal introduction, up to six projects, contact links and one revision.'],
 ['Website care',1500,25,'One month of care including two small content updates and a link check.'],
 ['Remote Wi-Fi consultation',1000,20,'One 30-minute call to discuss Wi-Fi placement and written recommendations.'],
 ['On-site assessment',2500,40,'One hour at one agreed site. Coverage check and written action list.'],
 ['Custom work',0,0,'']
]
export const today=(days=0)=>{
 const now=new Date(Date.now()+days*86400000+10800000)
 return now.toISOString().slice(0,10)
}
export const cents=x=>/^\d{1,8}(\.\d{1,2})?$/.test(String(x))?Math.round(Number(x)*100):0
export const money=(c,n)=>c+' '+(n/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
export const paid=b=>b.payments.reduce((n,p)=>n+p.amount,0)
export const balance=b=>b.total-paid(b)
export const ref=r=>r.id.slice(0,10).replace('-','').toUpperCase()
export const status=b=>b.stage!=='Invoice'?b.stage:balance(b)===0?'Paid':b.due<today()?'Overdue':paid(b)?'Part paid':'Invoice'
export const due=b=>!['Paid','Closed'].includes(status(b))&&b.next&&b.next<=today()
export function recordPayment(b,p){
 if(b.stage!=='Invoice'||!Number.isSafeInteger(p.amount)||p.amount<1||p.amount>balance(b)||!p.ref.trim()||b.payments.some(x=>x.ref.toLowerCase()===p.ref.toLowerCase()))throw Error('Check the reference and amount. Duplicate references and overpayments are blocked.')
 return {...b,payments:[...b.payments,p],next:p.amount===balance(b)?'':b.due}
}
export function documentText(r){
 const b=r.body,m=n=>money(b.currency,n),stage=b.stage==='Invoice'?'Invoice':b.stage==='Quote'?'Quotation':b.stage
 const deposit=Math.round(b.total*b.pct/100)
 return ['NETASH  /  Edwin Ashilaka Ouma','netash.co.ke   •   +254 769 058 951','',stage+'  /  '+stage[0]+'-'+ref(r),'Issued '+(b.issued||b.created),b.stage==='Invoice'?(balance(b)===0?'PAID IN FULL  /  PAYMENT RECEIPT':'Due '+b.due):null,'','For '+b.name,b.email||null,b.service,b.scope,'',b.terms,'','Total    '+m(b.total),deposit?'Deposit portion    '+m(deposit):null,
 ...(b.stage==='Invoice'?['Received    '+m(paid(b)),'Balance    '+m(balance(b)),...b.payments.map(p=>p.date+' · '+p.method+' · '+m(p.amount)),b.link?.url?(b.link.test?'TEST ONLY · sandbox link  ':'Payment link  ')+b.link.url:null]:[]),
 b.stage==='Quote'?'Please confirm the scope and price before we start.':null].filter(x=>x!==null).join('\n')
}
