// Run with Node 22+. The default mode reads only the five public NETASH pages.
// For submission pipe a short-lived OAuth access token (webmasters scope) via stdin.
// Never put a credential in a command argument, a file or a GitHub issue.
import assert from 'node:assert/strict'
const root = 'https://netash.co.ke/'
const sitemap = root+'sitemap.xml'
const mode = process.argv[2] || 'check'
assert(['check','submit'].includes(mode),'Use check or submit')
async function read(url,options={}){
  const r=await fetch(url,{...options,redirect:'error',signal:AbortSignal.timeout(15000)})
  if(!r.ok) throw Error('HTTP '+r.status+' for '+new URL(url).pathname)
  return r
}
const xml = await (await read(sitemap)).text()
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1])
for(const path of ['','netash-studio.html','speed-test.html','wifi-installation.html','cctv-installation.html','network-consultation.html']){
  const url=root+path
  assert(urls.includes(url),'Missing from sitemap: '+url)
  const response=await read(url)
  const body=await response.text()
  assert(body.includes('rel="canonical" href="'+url+'"') && body.includes('<title>'),'Metadata missing for '+url)
  assert(!/noindex/i.test(response.headers.get('x-robots-tag')||'')&&!/<meta[^>]+noindex/i.test(body),'Indexing disabled for '+url)
  if(path==='speed-test.html')assert(body.includes('.apk"'),'Missing Android link')
  console.log('PASS',url)
}
if(mode==='submit'){
  if(process.stdin.isTTY) throw Error('Use a private OAuth token pipe. Do not paste credentials.')
  let token=''
  for await (const chunk of process.stdin)token+=chunk
  if(!token.trim()||/\s/.test(token.trim()))throw Error('Missing or invalid OAuth input')
  const headers={Authorization:'Bearer '+token.trim()}
  const api='https://www.googleapis.com/webmasters/v3/sites'
  const {siteEntry=[]}=await (await read(api,{headers})).json()
  const site=['sc-domain:netash.co.ke',root].find(url=>siteEntry.some(e=>e.siteUrl===url&&['siteOwner','siteFullUser'].includes(e.permissionLevel)))
  assert(site,'No matching Search Console property with full access')
  await read(api+'/'+encodeURIComponent(site)+'/sitemaps/'+encodeURIComponent(sitemap),{method:'PUT',headers})
  console.log('Google accepted the sitemap submission for',site)
}
