import { latestAndroid } from './src/publishedAndroid.js'

const base = 'https://netash.co.ke'
const owner = 'Edwin Ashilaka Ouma'
const person = { '@type':'Person', '@id':base+'/#edwin', name:owner, url:base+'/', image:base+'/avatar-clean.jpg' }
const apk = latestAndroid()
export const entries = [
  {
    slug:'netash-studio', label:'NETASH Studio', title:'NETASH Studio | Website Builder & Client Login in Kenya',
    heading:'NETASH Studio',
    intro:'Edit your business website from your own dashboard. Edwin Ashilaka Ouma sets up your NETASH Studio project and invites you to update photos, prices and text from your phone or computer.',
    description:'Explore NETASH Studio, a website builder for Kenyan businesses and portfolios. Try the live editor demo, request a website or sign in to manage your site.',
    steps:[
      ['Try the editor','Open the live demo and choose a café, hotel or portfolio. Change the name, pick a colour and preview a new image. The demo leaves published sites untouched.'],
      ['Bring your own site','Choose a template or share a public page you own. Clone Mode can bring its layout into a draft. Forms, payments and sign-ins need their own setup.'],
      ['Update your business details','Use your invitation to sign in. Edit a headline, replace a product photo or change a price. Check the preview on a small screen before submitting changes for review.'],
      ['Plan your launch','Discuss the address you want to use with Edwin. Confirm the publishing and domain arrangements before sharing your site with customers.']
    ]
  },
  {
    slug:'speed-test', label:'Speed test', title:'Wi-Fi & Internet Speed Test for Android | NETASH_OS',
    heading:'Test your internet speed on Android.',
    intro:'Download NETASH_OS to measure download speed, upload speed and ping on Wi-Fi or mobile data. Sign in with Google or email and tap SPEED on the dashboard.',
    description:'Download NETASH_OS for Android. Test Wi-Fi and mobile internet speed, view ping and jitter, and compare download and upload graphs from your phone.',
    steps:[
      ['Start near the router','Connect to the Wi-Fi you want to check. Pause other downloads and stay in one spot. Tap SPEED and wait for both gauges to finish. Write down the server label and ping alongside your result.'],
      ['Repeat in the problem room','Use the same phone and network. Compare runs with the same server label where possible. If the speed drops only in the next room, check signal strength there before buying a faster internet plan.'],
      ['Read the graph','Blue shows download and purple shows upload. A brief peak can be higher than the final reading. Ping measures response time in milliseconds. Jitter tells you how much that time varies.'],
      ['Keep the comparison fair','A different server or time of day can change the result. Check units too. A download of 10 MB/s equals 80 Mbps. Save the location and notes in Field Sites so you can repeat the check after a repair.']
    ]
  },
  {
    slug:'wifi-installation', label:'Wi-Fi & fibre', title:'Wi-Fi & Fibre Installation in Kenya | NETASH',
    heading:'Wi-Fi where you actually work.',
    intro:'Edwin Ashilaka Ouma plans and installs wireless networks, fibre links and structured cabling in Kenya. Start with the rooms that need reliable coverage and the number of people sharing the connection.',
    description:'Request Wi-Fi installation, access point setup, fibre splicing or network cabling in Kenya from Edwin Ashilaka Ouma at NETASH.',
    steps:[
      ['Weak Wi-Fi in one room','Compare a test by the router with one at the desk or counter where service drops. Share both results. Walls, distance and access point placement can make one room slower than the rest.'],
      ['A new home, office or hotspot','List the floors, busy areas and expected users. Edwin can plan access point positions, wired connections and MikroTik configuration around those demands.'],
      ['Fibre and structured cabling','For a new link or repair, describe the two endpoints, the approximate cable route and any existing fibre termination. This helps identify the splicing, cabling and rack work to include in the quote.']
    ]
  },
  {
    slug:'cctv-installation', label:'CCTV', title:'CCTV Installation & Recorder Setup in Kenya | NETASH',
    heading:'Plan your CCTV coverage.',
    intro:'Work with Edwin Ashilaka Ouma on camera positioning, cabling and recorder setup for your premises in Kenya. A useful quote starts with what each camera needs to capture.',
    description:'Request a CCTV installation quote in Kenya from NETASH. Discuss camera placement, network cabling, NVR and DVR setup with Edwin Ashilaka Ouma.',
    steps:[
      ['Start with the view','List entrances, stock rooms or other areas that need coverage. A wide view of a yard and a clear view of a doorway call for different camera positions. Mention lighting after dark.'],
      ['Check the existing equipment','For an upgrade, share the recorder model and camera count. Edwin can assess whether an IP camera and network video recorder (NVR) or a digital video recorder (DVR) setup suits the existing cabling.'],
      ['Plan for playback','Decide who needs access, how many days of recordings you expect to keep and whether you need remote viewing. Ask for a playback demonstration when the system is handed over.']
    ]
  },
  {
    slug:'network-consultation',label:'Consultation',title:'Network & ICT Consultation in Kenya | Edwin Ashilaka Ouma',
    heading:'Get a second opinion on your network.',
    intro:'Edwin Ashilaka Ouma, the network technician behind NETASH, helps teams in Kenya investigate recurring faults, assess equipment and plan network upgrades.',
    description:'Book a network consultation with Edwin Ashilaka Ouma in Kenya for Wi-Fi faults, MikroTik networks, fibre links and ICT infrastructure planning.',
    steps:[
      ['Recurring outages','Note when the fault happens and whether wired devices lose access too. Include the number of affected users, what still works and what you have already tried.'],
      ['Equipment decisions','Before replacing a router, share your internet package speed, device count and layout. A review can help distinguish a coverage problem from a capacity problem.'],
      ['Planning a rollout','For multiple sites, bring a list of locations, existing links, target opening dates and budget priorities. Discuss the order of work, equipment requirements and how to check each installation.']
    ]
  }
]
const css = `
*{box-sizing:border-box}body{margin:0;background:#081219;color:#f2f8fa;font:17px/1.65 system-ui,sans-serif;--mint:#86f4d6}main,header,footer{width:min(1120px,90%);margin:auto}a{color:var(--mint);text-underline-offset:5px}header,nav,footer{display:flex;flex-wrap:wrap;align-items:center;gap:12px 24px}header,footer{justify-content:space-between;padding:22px 0;font-size:15px}header{border-bottom:1px solid #2c404b}header a{text-decoration:none;color:#e5f0f3}header>a{font:bold 23px monospace;letter-spacing:3px}a[aria-current],a:hover,small{color:var(--mint)}a:focus-visible{outline:3px solid #fff;outline-offset:4px}article{display:grid;grid-template-columns:1.3fr 1fr;align-items:center;gap:6%;padding:64px 0}small,b{font:600 13px monospace;letter-spacing:1.6px;color:var(--mint)}h1{font-size:clamp(38px,5.1vw,76px);line-height:1.03;letter-spacing:-.055em;margin:18px 0}p{color:#c0d1d9;margin:12px 0}.cta{display:inline-block;background:var(--mint);color:#08211c!important;padding:14px 22px;border-radius:10px;font-weight:700;text-decoration:none;margin:12px 0}.cta:hover{background:white}figure{margin:0;padding:18px;border-radius:24px;border:1px solid #29454e;background:radial-gradient(ellipse at top,#15484a,#0b1720 80%)}img{width:100%;height:auto;display:block;border-radius:15px}figcaption,aside,details{font-size:15px;color:#bdd2da}figcaption{padding:12px 4px 0}summary{cursor:pointer;color:var(--mint);padding:10px 0}code{overflow-wrap:anywhere}section{display:grid;grid-template-columns:1fr 1.45fr;gap:5%;padding:26px 0;border-top:1px solid #29404a}h2{margin:6px 0;font-size:24px;line-height:1.22;letter-spacing:-.03em}section p{margin:0}footer{border-top:1px solid #29404a;margin-top:30px}figure svg{display:block;width:100%} @media(max-width:780px){article,section{display:block;padding:28px 0}figure{margin:22px auto 0;max-width:420px}nav{gap:8px 16px;font-size:14px}h2{margin-bottom:14px}}
`
const escape = s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
function render(page) {
  const studio=page.slug==='netash-studio'
  const speed=page.slug==='speed-test'
  const url=base+'/'+page.slug+'.html'
  const image=base+(speed?'/netash-showcase/field-result.svg':'/avatar-clean.jpg')
  const chat='https://wa.me/254769058951?text='+encodeURIComponent('Hi Edwin, I would like to discuss '+page.label+' with NETASH. My town and project are ')
  const entity=studio?{'@type':'WebApplication',name:'NETASH Studio',applicationCategory:'BusinessApplication',operatingSystem:'Web browser',creator:person}:speed?{'@type':'SoftwareApplication','@id':base+'/#netash-os',name:'NETASH_OS',operatingSystem:'Android 7 or later',applicationCategory:'UtilitiesApplication',creator:person,downloadUrl:apk.url,screenshot:image}:
    {'@type':'Service',name:page.title.split(' | ')[0],provider:person,areaServed:{'@type':'Country',name:'Kenya'}}
  const schema=JSON.stringify({'@context':'https://schema.org',...entity,url,description:page.description}).replaceAll('<','\\u003c')
  const art=studio?'<img src="/preview-coffee.webp" alt="Café website sample from the NETASH Studio editor"><figcaption>Try the café template in the <a href="/#studio">interactive Studio demo →</a></figcaption>':speed?'<img width="380" height="408" src="/netash-showcase/field-result.svg" alt="NETASH_OS download and upload gauges with a speed history graph"><figcaption>Example field test. The server location was unverified. Your results will vary.</figcaption>':
  `<svg viewBox="0 0 400 266" role="img" aria-label="Edwin Ashilaka Ouma"><circle cx="200" cy="148" r="126" fill="none" stroke="#6ae9df" stroke-dasharray="2 6"/><circle cx="200" cy="148" r="111" stroke="#4fa69e" fill="#0b1922"/><image href="/avatar-clean.jpg" x="85" y="8" width="230" height="345"/></svg><figcaption>Edwin Ashilaka Ouma · Network technician, Kenya</figcaption>`
  return `<!doctype html><html lang="en-KE"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(page.title)}</title><meta name="description" content="${escape(page.description)}"><link rel="canonical" href="${url}">
<meta property="og:title" content="${escape(page.title)}"><meta property="og:url" content="${url}"><meta property="og:description" content="${escape(page.description)}"><meta property="og:image" content="${image}"><meta property="og:type" content="website">
<link rel="icon" href="/netash-n.png" type="image/png" sizes="96x96" />
<link rel="icon" href="/favicon.svg?v=netash-n" type="image/svg+xml" sizes="any" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" /><style>${css}</style><script type="application/ld+json">${schema}</script></head>
<body><header><a href="/">NETASH</a><nav>${entries.map(e=>`<a href="/${e.slug}.html"${page===e?' aria-current="page"':''}>${escape(e.label)}</a>`).join('')}</nav></header>
<main><article><div><small>${speed?'NETASH_OS / ANDROID':'NETASH / KENYA'}</small><h1>${page.heading}</h1><p>${page.intro}</p>
${studio?`<a class="cta" href="/client">Client sign-in →</a><p><a href="/#studio">Try the live demo</a> · <a href="${chat}">Request a website ↗</a></p>`:speed?`<a class="cta" href="${apk.url}">${apk.button} ↓</a><aside>${apk.version} · Sign-in required</aside>
<details><summary>Installation, data use and privacy</summary><p>Back up field records first. Open the APK on Android and turn off browser installation permissions afterward. Use the app bell to check for updates.</p><p>Optional Speedchecker tests require background location and can use substantial data. Speedchecker may run tests in the background and share location and network measurements with its clients. You can decline and use other tools.</p><a href="${apk.notes}">Release notes</a><p>APK SHA-256</p><code>${apk.sha256}</code></details>`:
`<a class="cta" href="${chat}">Ask Edwin on WhatsApp ↗</a><aside>Include your town and project scope. Leave out passwords and private camera footage.</aside>`}
</div><figure>${art}</figure></article>
${page.steps.map(([heading,body],i)=>`<section><div><b>0${i+1}</b><h2>${heading}</h2></div><p>${body}</p></section>`).join('')}
<p>${studio?'<a href="/#contact">Contact Edwin about NETASH Studio →</a>':speed?'<a href="/network-consultation.html">Talk to Edwin about your results →</a>':'<a href="/speed-test.html">Test your connection with NETASH_OS →</a>'}</p></main>
<footer><a href="/">Edwin Ashilaka Ouma · NETASH</a><a href="/netash-notices.html">Privacy &amp; terms</a></footer></body></html>`
}
export default function searchPages(){
  return { name:'netash-public-guides',apply:'build',generateBundle(){
    for(const page of entries)this.emitFile({type:'asset',fileName:page.slug+'.html',source:render(page)})
  }}
}
