import {host,apikey} from '../src/store.js'

export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store')
  if(req.method!=='GET')return res.status(405).end()
  try{
    const r=await fetch(host+'/rest/v1/rpc/read_layout4142',{
      method:'POST',headers:{apikey,'Content-Type':'application/json'},
      body:'{}',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(6000)
    })
    if(!r.ok)throw Error()
    const {revision,drawer,banner,academy,game,scores}=await r.json()
    if(!Number.isSafeInteger(revision)||revision<1||!drawer)throw Error()
    res.setHeader('Cache-Control','public, max-age=0, s-maxage=15')
    return res.status(200).json({revision,drawer,banner,academy,game,scores})
  }catch{return res.status(503).end()}
}
