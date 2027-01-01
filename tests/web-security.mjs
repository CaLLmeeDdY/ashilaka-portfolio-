import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const routes=JSON.parse(read('vercel.json')).headers
const rules=path=>Object.fromEntries(routes.filter(x=>x.source==='/(.*)'||x.source===path).flatMap(x=>x.headers.map(h=>[h.key,h.value])))
for(const path of ['/','/client','/admin']){
 const h=rules(path),csp=h['Content-Security-Policy']
 assert.equal(h['Referrer-Policy'],'no-referrer')
 assert.equal(h['X-Content-Type-Options'],'nosniff')
 for(const directive of ["default-src 'self'","script-src 'self'","script-src-attr 'none'","base-uri 'none'","object-src 'none'","manifest-src 'self'","worker-src 'self'","frame-src 'self'","form-action 'self'"])assert(csp.split('; ').includes(directive))
 assert.match(h['Permissions-Policy'],/camera=\(\).*microphone=\(\).*serial=\(\)/)
 if(path!=='/'){
  assert.match(csp,/frame-ancestors 'none'/)
  assert.match(h['Cache-Control'],/no-store/)
  assert.equal(h['Cross-Origin-Opener-Policy'],'same-origin')
  assert.equal(h['X-Frame-Options'],'DENY')
 }else assert.match(csp,/frame-ancestors 'self'/)
}
const store=read('src/store.js')
const safe=new Function(store.slice(store.indexOf('export function safe'),store.indexOf('export const photo')).replace('export ','')+';return safe')()
for(const link of ['https://netash.co.ke/','https://example.org/a file?x=1%20a#ref','https://github.com/example/repo/releases/download/v1/app.apk'])assert.equal(safe(link),link)
for(const link of [undefined,{},'http://example.org','https://','https://user:pass@example.org','https://example.org\n','https://example.org:99999','https://example.org/\u202eabc'])assert.equal(safe(link),'')
assert.match(store,/credentials: "omit"/)
const main=read('src/main.jsx')
const callback=new Function('location','history','path',main.slice(main.indexOf('  const params = new URLSearchParams(location.hash'),main.indexOf('  const m = document.createElement("meta")'))+';return {authCode,ticket}')
let clean
const cb=search=>callback({search,hash:'#review=sample&access_token=untrusted'},{replaceState:(_,__,p)=>clean=p},'/admin')
assert.deepEqual(cb('?code=sample&payment=return&site=demo&refresh_token=sample'),{authCode:'sample',ticket:'sample'})
assert.equal(clean,'/admin?payment=return&site=demo')
assert.equal(cb('?code=1&code=2').authCode,null)
assert.equal(cb('?error=cancelled&code=1').authCode,null)
assert.equal(clean,'/admin')
const src=read('src/studioAuth.js').replace(/^import .*$/m,"const host='https://test.invalid',api=(...args)=>globalThis.mock(...args)")
const auth=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
const kv=new Map()
globalThis.sessionStorage={getItem:k=>kv.get(k),setItem:(k,v)=>kv.set(k,v),removeItem:k=>kv.delete(k)}
globalThis.history={replaceState(){}}
globalThis.location={origin:'https://studio.invalid',pathname:'/admin',assign(){}}
const user={id:'fixture',email:'test@example.invalid',email_confirmed_at:'test',identities:[{provider:'google'}]}
let calls=0
globalThis.mock=async()=>{calls++;return {access_token:'fixture',user}}
await auth.startOAuth('google','test')
assert.equal((await auth.finishOAuth('sample')).reviewTicket,'test')
await assert.rejects(auth.finishOAuth('sample'))
for(const change of [{verifier:'invalid'},{time:0},{time:Date.now()+90000}]){
 await auth.startOAuth('google')
 const key=[...kv.keys()][0]
 kv.set(key,JSON.stringify({...JSON.parse(kv.get(key)),...change}))
 await assert.rejects(auth.finishOAuth('sample'))
}
assert.equal(calls,1)
await auth.sendCode('email',user.email)
await auth.verifyCode('email',user.email,'123456')
assert.equal(kv.size,0)
globalThis.mock=async()=>{throw Error()}
await assert.rejects(auth.sendCode('email',user.email))
assert.equal(kv.size,0)
console.log('PASS headers, URL validation, callback privacy, payment and review flow, PKCE, OTP cleanup')
