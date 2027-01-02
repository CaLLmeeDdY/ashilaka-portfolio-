const repo = 'CaLLmeeDdY/ashilaka-portfolio-'
const source = 'https://api.github.com/repos/' + repo + '/releases?per_page=30'

// Only expose published NETASH_OS universal APKs. Never accept an arbitrary
// download origin, filename, or version from release notes.
export function releaseFeed(rows, portfolio=false) {
  const releases = new Map()
  for (const release of rows) {
    const tag = release.tag_name
    if (release.draft !== false || !release.published_at || !Array.isArray(release.assets)) continue
    for (const asset of release.assets) {
      const match = /^NETASH_OS-(\d+\.\d+\.\d+)-(\d{1,9})\.apk$/.exec(asset.name)
      if (!match || asset.state !== 'uploaded' || !(asset.size > 0)) continue
      const [,version,id] = match
      if (tag !== 'v'+version && !new RegExp('^v'+version.replaceAll('.', '\\.')+'-field\\.[0-9]+$').test(tag)) continue
      if (asset.browser_download_url !== 'https://github.com/'+repo+'/releases/download/'+tag+'/'+asset.name) continue
      const build = Number(id)
      if (releases.has(build) || build < 4000) continue
      const variants = {}
      if (portfolio && release.prerelease === false && tag === 'v'+version) {
        for (const abi of ['arm64-v8a','armeabi-v7a','x86_64']) {
          const name=asset.name.slice(0,-4)+'-'+abi+'.apk'
          const v=release.assets.find(a=>a.name===name)
          if (v?.state==='uploaded' && Number.isSafeInteger(v.size) && v.size>0 &&
              /^sha256:[a-f0-9]{64}$/.test(v.digest) &&
              v.browser_download_url==='https://github.com/'+repo+'/releases/download/'+tag+'/'+name)
            variants[abi]={bytes:v.size,sha256:v.digest.slice(7)}
        }
      }
      const urgent = /^\[urgent\]/i.test(release.name || '')
      releases.set(build,{version,build,tag,urgent,bytes:asset.size,
        ...(Object.keys(variants).length ? {variants} : {}),
        ...(/^sha256:[a-f0-9]{64}$/.test(asset.digest) ? {sha256:asset.digest.slice(7)} : {}),
        date:release.published_at.slice(0,10),
        notes:(release.body || '').replace(/\s+/g,' ').trim().slice(0,320)})
    }
  }
  return [...releases.values()].sort((a,b)=>b.build-a.build).slice(0,10)
}

// Only the public release list is shared. Never persist report responses.
let publicFeed
const quotas=new Map()
async function redis(command){
  const {UPSTASH_REDIS_REST_URL:url,UPSTASH_REDIS_REST_TOKEN:token}=process.env
  if(!token||!/^https:\/\/[a-z0-9-]+\.upstash\.io\/?$/i.test(url))return null
  try{
    const r=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      redirect:'error',signal:AbortSignal.timeout(400),body:JSON.stringify(command)})
    return r.ok?(await r.json()).result:null
  }catch{return null}
}
async function tooMany(req){
  const address=req.headers?.['x-vercel-forwarded-for']?.split(',')[0]?.trim()||req.socket?.remoteAddress
  if(!address)return false
  const key='netash:reports:'+Math.floor(Date.now()/60000)+':'+address
  const count=await redis(['EVAL',"local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],120) end; return n",1,key])
  if(Number.isInteger(count))return count>30
  if(quotas.size>=5000&&!quotas.has(key))quotas.delete(quotas.keys().next().value)
  quotas.set(key,(quotas.get(key)||0)+1)
  return quotas.get(key)>30
}
async function publicReleases(){
  if(publicFeed?.expires>Date.now())return publicFeed.data
  const key='netash:public-releases:v1'
  const raw=await redis(['GET',key])
  let data
  if(raw)try{data=JSON.parse(raw)}catch{data=null}
  if(!Array.isArray(data)||!data.length){
    const response=await fetch(source,{headers:{'User-Agent':'NETASH-Android-Updates','Accept':'application/vnd.github+json'},signal:AbortSignal.timeout(7500),redirect:'error'})
    if(!response.ok)throw Error()
    data=(await response.json()).filter(r=>r.draft===false&&r.published_at)
    if(!releaseFeed(data).length)throw Error()
    await redis(['SET',key,JSON.stringify(data),'EX',45])
  }
  publicFeed={data,expires:Date.now()+10000}
  return data
}

export default async function handler(req,res) {
  if (req.method === 'POST') {
    res.setHeader('Cache-Control','private, no-store')
    if(await tooMany(req)){res.setHeader('Retry-After','60');return res.status(429).end()}
    const authorization = req.headers?.authorization || ''
    if (!/^Bearer [A-Za-z0-9._-]+$/.test(authorization)) return res.status(401).end()
    try {
      const report = await fetch('https://gjfitxqclpsvjqplukbh.supabase.co/functions/v1/netash-owner-reports', {
        method:'POST', headers:{authorization}, signal:AbortSignal.timeout(15000), redirect:'error'
      })
      if (!report.ok) return res.status([401,403].includes(report.status)?report.status:503).end()
      const {rows} = await report.json()
      if (!Array.isArray(rows)) return res.status(503).end()
      return res.status(200).json({rows})
    } catch {return res.status(503).end()}
  }
  if (req.method !== 'GET') return res.status(405).end()
  try {
    const data = await publicReleases()
    const releases = releaseFeed(data,req.query?.portfolio === '1')
    if (req.query?.counts === '1') {
      for (const r of releases) {
        const asset = data.find(x=>x.tag_name===r.tag && !x.draft)?.assets?.find(a=>a.name==='NETASH_OS-'+r.version+'-'+r.build+'.apk')
        r.downloads = Number.isSafeInteger(asset?.download_count) ? asset.download_count : null
      }
    }
    if (!releases.length) throw Error()
    res.setHeader('Cache-Control','public, max-age=30, s-maxage=60, stale-if-error=3600')
    return res.status(200).json({releases})
  } catch {
    res.setHeader('Cache-Control','no-store')
    return res.status(503).json({message:'Release list temporarily unavailable'})
  }
}
