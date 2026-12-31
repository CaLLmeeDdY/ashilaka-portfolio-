import {createInterface} from 'node:readline'
let alerted=-Infinity,last=-Infinity
const errors=[]
for await(const line of createInterface({input:process.stdin})) {
  let row
  try {row=JSON.parse(line)} catch {continue}
  const {timeMs,status}=row??{}
  if(!Number.isSafeInteger(timeMs)||timeMs<last||!Number.isInteger(status)||status<500||status>599) continue
  last=timeMs
  while(errors.length && timeMs-errors[0]>=300000) errors.shift()
  errors.push(timeMs)
  if(errors.length>5) errors.shift()
  if(errors.length>=5 && timeMs-alerted>=300000) {
    const message='NETASH staging reached the five-error threshold in five minutes.'
    console.error(message)
    if(process.env.STAGE_ALERT_URL) {
      const target=new URL(process.env.STAGE_ALERT_URL)
      if(target.protocol!=='https:') process.exit(2)
      const ok=await fetch(target,{method:'POST',redirect:'error',signal:AbortSignal.timeout(5000),
        headers:{'content-type':'application/json'},body:JSON.stringify({text:message})}).then(r=>r.ok,()=>false)
      if(!ok) process.exit(2)
    }
    alerted=timeMs
  }
}
