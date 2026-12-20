const version = 'netash-iphone-v2'
const files = ['index.html','main.css','app.js','dashboard.js','app.webmanifest','icon-180.png','icon-192.png','icon-512.png'].map(f=>'/iphone/'+f)
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(version)
  await c.addAll(files.map(f=>new Request(f,{cache:'reload'})))
  await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys()) if(k.startsWith('netash-iphone-') && k!==version) await caches.delete(k)
  await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url)
  if(e.request.method!=='GET'||u.origin!==location.origin)return
  const key=u.pathname==='/iphone/'?'/iphone/index.html':u.pathname
  if(files.includes(key)) e.respondWith(caches.open(version).then(async c=>await c.match(key)||fetch(e.request)))
})
