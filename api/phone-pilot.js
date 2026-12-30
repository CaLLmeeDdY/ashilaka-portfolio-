import {host,apikey} from '../src/store.js'

export default async function handler(req,res){
  res.setHeader('Cache-Control','private, no-store')
  if(req.method!=='POST')return res.status(405).end()
  const auth=req.headers.authorization||''
  if(!/^Bearer [a-f0-9]{64}$/.test(auth))return res.status(401).end()
  const applied=req.body?.applied
  if(!Number.isSafeInteger(applied)||applied<0||applied>2147483647)return res.status(400).end()
  try{
    const response=await fetch(host+'/rest/v1/rpc/phone_samsung4136',{
      method:'POST',headers:{apikey,'Content-Type':'application/json'},
      redirect:'error',cache:'no-store',signal:AbortSignal.timeout(7000),
      body:JSON.stringify({device_key:auth.slice(7),applied_revision:applied})
    })
    if(!response.ok)throw Error()
    const data=await response.json()
    if(typeof data?.paired!=='boolean')throw Error()
    return res.status(200).json(data)
  }catch{return res.status(503).end()}
}
