import {latestAndroid} from './src/publishedAndroid.js'
import {pathToFileURL} from 'node:url'
const topic = 'netash_android_release_v1'
export function payload(feed, pin = latestAndroid()) {
  const r = feed?.releases?.[0]
  if (!Number.isSafeInteger(r?.build) || r.build <= 4126 || r.build > 999999999 ||
      !/^\d+\.\d+\.\d+$/.test(r.version) || r.tag !== 'v'+r.version ||
      !/^[0-9a-f]{64}$/.test(r.sha256) || r.sha256 !== pin.sha256 ||
      pin.url !== 'https://github.com/CaLLmeeDdY/ashilaka-portfolio-/releases/download/'+r.tag+'/NETASH_OS-'+r.version+'-'+r.build+'.apk') return null
  return {message:{topic,data:{kind:'netash.release.v1',build:String(r.build),version:r.version},
    android:{priority:'HIGH',ttl:'86400s',collapse_key:'netash_release',restricted_package_name:'ke.netash.os'}}}
}
async function send() {
  const {FCM_PROJECT,FCM_ACCESS,GITHUB_REF,GITHUB_REPOSITORY,GITHUB_EVENT_NAME} = process.env
  if (GITHUB_REF !== 'refs/heads/main' || GITHUB_REPOSITORY !== 'CaLLmeeDdY/ashilaka-portfolio-' ||
      GITHUB_EVENT_NAME !== 'push' || !FCM_ACCESS || !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(FCM_PROJECT)) throw Error('Release context missing')
  // Never use the first push-capable build to page devices that already have it.
  const build=Number(latestAndroid().url.match(/-(\d+)\.apk$/)?.[1])
  if (!build || build <= 4126) return
  for (let i=0; i<12; i++) {
    if (i) await new Promise(r=>setTimeout(r,15000))
    let body
    try {
      const res=await fetch('https://netash.co.ke/api/android-updates?release='+build,
        {signal:AbortSignal.timeout(8000),redirect:'error'})
      if(!res.ok)continue
      body=payload(await res.json())
    } catch {continue}
    if(!body)continue
    const result=await fetch('https://fcm.googleapis.com/v1/projects/'+FCM_PROJECT+'/messages:send',
      {method:'POST',headers:{Authorization:'Bearer '+FCM_ACCESS,'Content-Type':'application/json'},
       body:JSON.stringify(body),signal:AbortSignal.timeout(15000),redirect:'error'})
    if (!result.ok || !(await result.json()).name) throw Error('FCM did not confirm acceptance. HTTP '+result.status)
    console.log('FCM accepted the release signal for build '+build+'. Delivery is device-dependent.')
    return
  }
  throw Error('Feed did not match the approved download. No push sent.')
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  send().catch(e=>{console.error(e.message);process.exitCode=1})
}
