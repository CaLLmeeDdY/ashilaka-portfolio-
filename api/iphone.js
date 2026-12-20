import { isIP } from 'node:net'

// Fixed test payload only. Never forward requests or retain samples.
export default function handler(req,res){
  res.setHeader('Cache-Control','private, no-store')
  if(req.method==='GET'){
    const ip=String(req.headers['x-vercel-forwarded-for']||req.headers['x-forwarded-for']||'').split(',')[0].trim()
    return res.status(200).json({ip:isIP(ip)?ip:''})
  }
  if(req.method!=='POST')return res.status(405).end()
  if(req.headers['content-type']!=='application/octet-stream'||Number(req.headers['content-length'])!==262144)return res.status(400).end()
  return res.status(200).send('NETASH_OK')
}
