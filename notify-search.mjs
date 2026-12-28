import { createHash, sign } from 'node:crypto'
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs'
import { setTimeout as pause } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'
import { origin, staticPaths, portfolio, pages, sitemap } from './api/sitemap.js'

const key = '086169a7ea73b948c3794233ebed433e' // public IndexNow verification filename
const hash = x => createHash('sha256').update(JSON.stringify(x)).digest('hex')
const stateFile = '.search-state.json'
const summary = s => {
  console.log(s)
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, s+'\n\n')
}
async function request(url, options={}) {
  const r = await fetch(url, {...options,redirect:'error',signal:AbortSignal.timeout(20000)})
  if (!r.ok) throw Error(new URL(url).hostname+' HTTP '+r.status)
  return r
}
export function diff(before, after) {
  return [...new Set([...Object.keys(after), ...Object.keys(before)])]
    .filter(p => /^\/(?:[a-z0-9-]+\.html|pages\/[a-z0-9-]+)?$/.test(p) && before[p] !== after[p])
    .map(p=>origin+p)
}
export async function snapshot(body) {
  const result = {}
  const blocks = pages(body)
  for (const path of [...staticPaths,...blocks.keys()]) {
    const response = await request(origin+path)
    const html = await response.text()
    if (!response.headers.get('content-type')?.includes('text/html') ||
        /noindex/i.test(response.headers.get('x-robots-tag')||'') ||
        /<meta[^>]+noindex/i.test(html) ||
        !html.includes('rel="canonical" href="'+origin+(blocks.has(path)?'/':path)+'"'))
      throw Error('Check public metadata for '+path)
    // Studio sets the page canonical on render. Ignore JS/CSS bundle churn.
    const content = html.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'')
      .replace(/<[^>]+\b(?:src|href)="\/assets\/[^"]+"[^>]*>/gi,'')
    const extra = path==='/' ? [body,readFileSync('src/App.jsx','utf8')] : blocks.get(path)
    result[path] = hash([content,extra])
  }
  return result
}
export async function bing(urls) {
  if ((await (await request(origin+'/'+key+'.txt')).text()).trim()!==key) throw Error('Missing IndexNow verification')
  const r = await request('https://www.bing.com/indexnow',{
    method:'POST',headers:{'Content-Type':'application/json; charset=utf-8'},
    body:JSON.stringify({host:'netash.co.ke',key,urlList:urls})
  })
  if (![200,202].includes(r.status)) throw Error('Unexpected IndexNow response')
  summary('IndexNow received '+urls.length+' URLs (HTTP '+r.status+')')
}
export async function google(raw) {
  const {client_email,private_key} = JSON.parse(raw)
  const now = Math.floor(Date.now()/1000)
  const enc = v=>Buffer.from(JSON.stringify(v)).toString('base64url')
  const endpoint='https://oauth2.googleapis.com/token'
  const payload=enc({alg:'RS256',typ:'JWT'})+'.'+enc({iss:client_email,
    scope:'https://www.googleapis.com/auth/webmasters',aud:endpoint,iat:now,exp:now+600})
  const assertion=payload+'.'+sign('RSA-SHA256',Buffer.from(payload),private_key).toString('base64url')
  const token=await (await request(endpoint,{method:'POST',body:new URLSearchParams({
    grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion
  })})).json()
  if (!token.access_token) throw Error('Missing token')
  await request('https://www.googleapis.com/webmasters/v3/sites/sc-domain%3Anetash.co.ke/sitemaps/'+
    encodeURIComponent(origin+'/sitemap.xml'),{method:'PUT',headers:{Authorization:'Bearer '+token.access_token}})
  summary('Google accepted the sitemap.')
}
export async function run() {
  let state={}
  try {state=JSON.parse(readFileSync(stateFile,'utf8'))} catch(e) {if(e.code!=='ENOENT') throw e}
  let body
  for(let i=0;i<20;i++){
    const xml=await request(origin+'/sitemap.xml')
    const rev=xml.headers.get('x-portfolio-revision')
    body=await portfolio()
    if ((!rev || !process.env.GITHUB_SHA || rev===process.env.GITHUB_SHA) &&
        (await xml.text()).trim()===sitemap(body).trim()) break
    if(i===19) throw Error('Live deployment or sitemap is not ready')
    await pause(12000)
  }
  const current=await snapshot(body)
  const changed=diff(state.bing||{},current)
  if(changed.length){
    summary('### Public URLs changed or first observed\n'+changed.map(x=>'- '+x).join('\n'))
    summary('[Brave re-fetch form](https://search.brave.com/submit-url) requires human verification.')
    await bing(changed)
    state.bing=current
    writeFileSync(stateFile, JSON.stringify(state))
  }else summary('No IndexNow changes.')
  if(!process.env.GSC_SERVICE_ACCOUNT_JSON) {
    summary('Google uses the registered sitemap. Direct submission is not configured.')
  }else if(diff(state.google||{},current).length){
    await google(process.env.GSC_SERVICE_ACCOUNT_JSON)
    state.google=current
    writeFileSync(stateFile, JSON.stringify(state))
  }
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  run().catch(()=>{console.error('Search check failed. Check deployment, provider access and sitemap. Pending changes will retry.');process.exitCode=1})
