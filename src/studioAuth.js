import {api,host} from './store'
const key='studio.signin.pkce.v3'
export function clearChallenge(){
  try{sessionStorage.removeItem(key)}catch{ /* storage unavailable */ }
}
const encode=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
const redirect=()=>location.origin+'/admin'
export function eligible(user){
  return Boolean(user?.id && user.email_confirmed_at && user.email)
}
export function available(settings){
  const x=settings?.external||{}
  return Object.fromEntries(['google','apple','phone','email'].map(id=>[id,x[id]===true]))
}
async function challenge(provider,reviewTicket){
  const verifier=encode(crypto.getRandomValues(new Uint8Array(48)))
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))
  sessionStorage.setItem(key,JSON.stringify({verifier,time:Date.now(),reviewTicket,provider}))
  return {code_challenge:encode(new Uint8Array(digest)),code_challenge_method:'s256'}
}
export async function startOAuth(provider,ticket){
  if(!['apple','google'].includes(provider))throw Error('Select a supported provider.')
  try {
    const url=new URL('/auth/v1/authorize',host)
    url.search=new URLSearchParams({provider,redirect_to:redirect(),...await challenge(provider,ticket),...(provider==='google'?{prompt:'select_account'}:{})})
    location.assign(url.href)
  } catch {clearChallenge();throw Error('Sign-in could not start. Allow browser storage and try again.')}
}
function checked(result,method){
  const u=result?.user
  if(!result?.access_token||!eligible(u))throw Error('Use the verified email account linked to your Studio workspace.')
  if(method==='phone'&&!u.phone_confirmed_at)throw Error('Use a verified phone linked to your Studio account.')
  if(['apple','google'].includes(method)&&!u.identities?.some(i=>i.provider===method))throw Error('Sign in again with the selected provider.')
  return result
}
export async function finishOAuth(code){
  history.replaceState(null,'',location.pathname)
  try{
    const saved=sessionStorage.getItem(key)
    sessionStorage.removeItem(key)
    const {verifier,time,reviewTicket,provider}=JSON.parse(saved)
    if(!['google','apple','email'].includes(provider)||typeof verifier!=='string'||!/^[A-Za-z0-9_-]{64}$/.test(verifier)||!Number.isFinite(time)||Date.now()-time>600000||time>Date.now())throw Error()
    const session=await api('/auth/v1/token?grant_type=pkce',null,{auth_code:code,code_verifier:verifier})
    return {...checked(session,provider),reviewTicket}
  }catch{throw Error('Sign-in expired or was cancelled. Try again in this tab.')}
}
export async function sendCode(method,address,ticket){
  if(!['email','phone'].includes(method))throw Error('Unsupported sign-in method.')
  const email=method==='email'
  const params=email?await challenge(method,ticket):{channel:'sms'}
  try{
    await api('/auth/v1/otp'+(email?'?redirect_to='+encodeURIComponent(redirect()):''),null,{[method]:address,create_user:false,...params})
  }catch{if(email)clearChallenge();throw Error('Could not request a code. Check your details or try Google.')}
}
export async function verifyCode(method,address,code){
  if(!['email','phone'].includes(method)||!/^\d{6,10}$/.test(code))throw Error('Enter the code you received.')
  let result
  try{
    result=await api('/auth/v1/verify',null,{type:method==='phone'?'sms':'email',[method]:address,token:code})
  }catch{throw Error('Code invalid or expired. Check it or request a new one.')}
  clearChallenge()
  return checked(result,method)
}
