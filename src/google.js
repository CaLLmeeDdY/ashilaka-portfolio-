import {api,host} from './store'
const key = 'studio.google.pkce'
const encode = bytes => btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/, '')
export async function startGoogle(reviewTicket){
  try {
    const verifier = encode(crypto.getRandomValues(new Uint8Array(48)))
    const digest = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))
    sessionStorage.setItem(key,JSON.stringify({verifier,time:Date.now(),reviewTicket}))
    const url = new URL('/auth/v1/authorize',host)
    url.search = new URLSearchParams({provider:'google',redirect_to:location.origin+'/admin',code_challenge:encode(new Uint8Array(digest)),code_challenge_method:'s256',prompt:'select_account'})
    location.assign(url.href)
  } catch { throw Error('Google sign-in could not start. Allow browser storage and try again.') }
}
export async function finishGoogle(code){
  history.replaceState(null,'',location.pathname)
  try {
    const saved = sessionStorage.getItem(key)
    sessionStorage.removeItem(key)
    const {verifier,time,reviewTicket} = JSON.parse(saved)
    if (!verifier || !Number.isFinite(time) || Date.now()-time>600000) throw Error()
    const result = await api('/auth/v1/token?grant_type=pkce',null,{auth_code:code,code_verifier:verifier})
    if (!result.access_token || !result.user?.id || !result.user.email_confirmed_at || !result.user.identities?.some(i=>i.provider==="google")) throw Error()
    return {...result,reviewTicket}
  } catch { throw Error('Google sign-in expired or was cancelled. Try again in this tab.') }
}
