import {host} from '../src/store.js'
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

export default async function handler(req,res) {
  if (req.method === 'POST') {
    res.setHeader('Cache-Control','private, no-store')
    const authorization = req.headers?.authorization || ''
    if (!/^Bearer [A-Za-z0-9._-]+$/.test(authorization)) return res.status(401).end()
    try {
      const report = await fetch(host+'/functions/v1/netash-owner-reports', {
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
    const response = await fetch(source, {headers:{'User-Agent':'NETASH-Android-Updates','Accept':'application/vnd.github+json'},signal:AbortSignal.timeout(7500),redirect:'error'})
    if (!response.ok) throw Error()
    const data = await response.json()
    const releases = releaseFeed(data,req.query?.portfolio === '1')
    if (req.query?.counts === '1') {
      for (const r of releases) {
        const asset = data.find(x=>x.tag_name===r.tag && !x.draft)?.assets?.find(a=>a.name==='NETASH_OS-'+r.version+'-'+r.build+'.apk')
        r.downloads = Number.isSafeInteger(asset?.download_count) ? asset.download_count : null
      }
    }
    if (!releases.length) throw Error()
    res.setHeader('Cache-Control','public, max-age=60, s-maxage=120, stale-if-error=3600')
    return res.status(200).json({releases})
  } catch {
    res.setHeader('Cache-Control','no-store')
    return res.status(503).json({message:'Release list temporarily unavailable'})
  }
}

