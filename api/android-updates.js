const repo = 'CaLLmeeDdY/ashilaka-portfolio-'
const source = 'https://api.github.com/repos/' + repo + '/releases?per_page=30'

// Only expose published NETASH_OS universal APKs. Never accept an arbitrary
// download origin, filename, or version from release notes.
export function releaseFeed(rows) {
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
      const urgent = /^\[urgent\]/i.test(release.name || '')
      releases.set(build,{version,build,tag,urgent,bytes:asset.size,
        ...(/^sha256:[a-f0-9]{64}$/.test(asset.digest) ? {sha256:asset.digest.slice(7)} : {}),
        date:release.published_at.slice(0,10),
        notes:(release.body || '').replace(/\s+/g,' ').trim().slice(0,320)})
    }
  }
  return [...releases.values()].sort((a,b)=>b.build-a.build).slice(0,10)
}

export default async function handler(req,res) {
  if (req.method !== 'GET') return res.status(405).end()
  try {
    const response = await fetch(source, {headers:{'User-Agent':'NETASH-Android-Updates','Accept':'application/vnd.github+json'},signal:AbortSignal.timeout(7500),redirect:'error'})
    if (!response.ok) throw Error()
    const releases = releaseFeed(await response.json())
    if (!releases.length) throw Error()
    res.setHeader('Cache-Control','public, max-age=60, s-maxage=120, stale-if-error=3600')
    return res.status(200).json({releases})
  } catch {
    res.setHeader('Cache-Control','no-store')
    return res.status(503).json({message:'Release list temporarily unavailable'})
  }
}
