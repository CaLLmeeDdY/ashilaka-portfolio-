import { entries } from '../searchPages.js'
import { api } from '../src/store.js'

export const origin = 'https://netash.co.ke'
export const staticPaths = ['/', ...entries.map(p => '/' + p.slug + '.html')]

// Same public RPC view and visibility rules as renderLive and PageLinks.
// Never enumerate tenants or read unpublished project data.
export async function portfolio() {
  const rows = await api('live?select=body&slug=eq.netash')
  if (!Array.isArray(rows) || (rows.length && !rows[0]?.body)) throw Error('Publication unavailable')
  return rows[0]?.body || {}
}
export function pages(body) {
  const map = new Map()
  for (const b of body.blocks ?? []) {
    if (!b || b.hidden || !Array.isArray(b.items) || !b.items.length ||
        typeof b.page !== 'string' || !/^[a-z0-9-]{1,160}$/.test(b.page)) continue
    const path = '/pages/' + b.page
    if (!map.has(path)) map.set(path, [])
    map.get(path).push(b)
  }
  return map
}
export function sitemap(body) {
  const paths = [...staticPaths, ...Array.from(pages(body).keys()).sort()]
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    paths.map(path => '  <url><loc>' + origin + path + '</loc></url>').join('\n') +
    '\n</urlset>\n'
}
export default async function handler(req, res) {
  if (!['GET','HEAD'].includes(req.method)) return res.status(405).end()
  try {
    const xml = sitemap(await portfolio())
    if (process.env.VERCEL_GIT_COMMIT_SHA) res.setHeader('X-Portfolio-Revision', process.env.VERCEL_GIT_COMMIT_SHA)
    res.setHeader('Content-Type', 'application/xml; charset=utf-8')
    res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=60')
    return res.status(200).end(req.method === 'HEAD' ? undefined : xml)
  } catch {
    // Never replace the last complete list with a partial one during an outage.
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Retry-After','120')
    return res.status(503).end()
  }
}
