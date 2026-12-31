import {guard} from '../server/guard.js'
import {host,apikey} from '../src/store.js'
export default async function session(req,res) {
  res.setHeader('Cache-Control','private,no-store')
  if(req.method!=='POST') return res.status(405).end()
  if(!await guard(req,res,'auth')) return
  const {email,password}=req.body
  if(Object.keys(req.body).length!==2 || typeof email!=='string' || email.length>254 ||
    !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || typeof password!=='string' ||
    !password.length || password.length>1024) return res.status(400).json({})
  try {
    const r=await fetch(host+'/auth/v1/token?grant_type=password',{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(8000),
      headers:{apikey,'Content-Type':'application/json'},body:JSON.stringify({email,password})
    })
    if(!r.ok) return res.status(r.status===429?429:r.status>=500?503:401).json({})
    const {access_token,user}=await r.json()
    if(!access_token || !user?.id) throw Error()
    return res.status(200).json({access_token,user})
  } catch {return res.status(503).json({})}
}
