import {createHash} from 'node:crypto'
import {host} from '../src/store.js'

// A server-only RPC with a fixed destination. Never pass caller headers to it.
export async function rpc(name, args) {
  const key = process.env.NETASH_STAGE_SERVICE_KEY
  if (!key || !/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(host))
    throw Error('Staging unavailable')
  const r = await fetch(host+'/rest/v1/rpc/netash_'+name, {
    method:'POST', redirect:'error', signal:AbortSignal.timeout(3500),
    headers:{apikey:key, Authorization:'Bearer '+key,'Content-Type':'application/json'},
    body:JSON.stringify(args)
  })
  if (!r.ok) throw Error('Staging unavailable')
  return r.json()
}

export async function reserve(reference, amount, test) {
  if (!test || !Number.isSafeInteger(amount) || amount < 1 ||
      !/^[a-zA-Z0-9-]{8,120}$/.test(reference)) throw Error('Invalid test payment')
  return (await rpc('reserve',{ref:reference,minor:amount})) === true
}

export async function guard(req,res,scope) {
  const stop = (status,message) => {
    res.status(status).json({message})
    return false
  }
  if (process.env.PAYSTACK_SECRET_KEY && !process.env.PAYSTACK_SECRET_KEY.startsWith('sk_test_'))
    return stop(403,'Only test payments are allowed.')
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body) ||
      !/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))
    return stop(400,'Expected a JSON object.')
  if (Buffer.byteLength(JSON.stringify(req.body))>16384) return stop(413,'Request too large.')
  const ip = process.env.VERCEL ? req.headers['x-vercel-forwarded-for'] : req.socket?.remoteAddress
  if (!ip) return stop(503,'Unable to check request.')
  try {
    const bucket = createHash('sha256').update(scope+'|'+ip).digest('hex')
    const ok = await rpc('limit',{bucket,cap:scope==='auth'?6:30})
    if (ok===true) return true
    res.setHeader('Retry-After','60')
    return stop(429,'Try again in one minute.')
  } catch { return stop(503,'Please try again later.') }
}
