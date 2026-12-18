import { useEffect, useRef } from 'react';
import MatrixBackground from './MatrixBackground';
import EquipmentLab from './EquipmentLab';
import './App.css';

const links = ['Projects', 'Equipment', 'Expertise', 'Experience', 'About'];
const contact = { email:'ashilakaedwin@gmail.com', chat:'https://wa.me/254769058951', github:'https://github.com/CaLLmeeDdY' };
const release = contact.github + '/ashilaka-portfolio-/releases/';
const fieldBuild = {"url": "https://github.com/CaLLmeeDdY/ashilaka-portfolio-/releases/download/v4.0.0-field.1/NETASH_OS-4.0.0-4000.apk", "sha256": "853e09a29015caca98d3c82aa2b4a7cb3c7d50183b52d4582e0479feaffdb84a"};
const testFlight = '';
const requestBeta = platform => 'mailto:'+contact.email+'?subject='+encodeURIComponent('NETASH_OS v4 • '+platform+' testing')+'&body='+encodeURIComponent('I would like to test NETASH_OS on '+platform+'. My device model and OS version are ');
const captures = [
  ['diagnostics','Speed & latency','Run SPEED to measure download and upload rates. Open Details in v4 to see how much delay rises under load.'],
  ['dashboard','Connection overview','Check Wi-Fi signal, gateway and addressing. Start PING to watch latency and packet loss as you move around the site.'],
  ['workspace','Field Sites','Save a location with a Wi-Fi reading and notes, even offline. Find the nearest saved site and open directions in Google Maps.'],
  ['recon','Device discovery','On a network you manage, see which devices respond and review the details they advertise.'],
  ['tools','Field tools','Open the drawer to calculate a subnet, trace a route or revisit a previous diagnostic result.']
];
const services = [
  ['Network infrastructure','I plan the physical topology, route structured cabling and organize racks and optical distribution frames (ODFs).'],
  ['Fiber optics & rigging','I route and splice fiber, rig cable runs and maintain physical links in the field.'],
  ['Wireless networks','I install access points, configure controllers and troubleshoot coverage and connection issues.'],
  ['CCTV & surveillance','I install cameras and configure network and digital video recorders for institutional sites.'],
  ['Network operations','I configure MikroTik systems, diagnose connectivity faults and support day-to-day network operations.'],
  ['ICT consultancy','I assess existing infrastructure, recommend equipment and plan deployments around site requirements.'],
  ['Technical leadership','I plan installations, coordinate field teams and supervise work on site.'],
  ['Software development','I build Android diagnostic tools and web utilities for networking technicians under the NETASH name.']
];
function Arrow({up=false}){
  return <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path transform={up?'rotate(-45 12 12)':undefined} d="M3 12h17m-7-7 7 7-7 7"/>
  </svg>;
}
function Logo(){
  return <a className="logo" href="#home" aria-label="NETASH home"><svg viewBox="0 0 38 36" width="34" height="32" aria-hidden="true">
    <path fill="currentColor" d="M0 31 9 5h6l8 15 5-15h8l-9 26h-6l-8-15-5 15Z"/>
  </svg>NETASH</a>;
}
function Header(){
  return <header><div className="wrap top">
    <Logo/>
    <nav id="links" aria-label="Portfolio">{links.map(l=><a key={l} href={'#'+l.toLowerCase()}>{l}</a>)}</nav>
    <div className="utilities">
      <button className="theme" type="button" aria-label="Use light theme">
        <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">
          <g className="sun"><circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/></g>
          <path className="moon" d="M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z"/>
        </svg>
      </button>
      <a className="connect" href="#contact">Contact <Arrow up/></a>
      <button className="menu" aria-expanded="false" aria-controls="links" aria-label="Open navigation"><i/><i/></button>
    </div>
  </div></header>;
}
function Hero(){
  return <section className="hero wrap" id="home">
    <div className="headline">
      <p className="eyebrow"><span className="signal"/> Based in Kenya <span className="time"/></p>
      <h1>Edwin<br/>Ashilaka Ouma<span>.</span></h1>
      <p className="role">Lead Network Technician, ICT Consultant <br className="wide"/>&amp; Developer</p>
      <p className="intro">I build fiber and wireless networks, lead installation teams and develop the tools I use to troubleshoot connections in the field.</p>
      <div className="actions"><a href="#projects" className="primary">Explore my work <Arrow/></a><a href="#expertise" className="plain">My services <Arrow up/></a></div>
    </div>
    <figure className="portrait">
      <div className="orb" aria-hidden="true"/>
      <svg className="orbit" viewBox="0 0 500 500" aria-hidden="true">
        <circle cx="250" cy="250" r="241" strokeDasharray="1 8" strokeWidth="6"/>
        <circle cx="250" cy="250" r="226" strokeWidth=".6"/>
        <path d="M9 250h22m438 0h22M250 9v22m0 438v22"/>
        <circle cx="410" cy="90" r="5" fill="currentColor"/>
      </svg>
      <img src="/avatar-clean.jpg" width="1024" height="1536" alt="Edwin Ashilaka Ouma" fetchPriority="high"/>
    </figure>
  </section>;
}
function Project(){
  return <section id="projects" className="section wrap">
    <div className="project">
      <div className="project-intro"><p className="eyebrow">01 / Selected work</p><h2>NETASH<span>_</span>OS</h2>
      <p>When a client reports slow Wi-Fi, I use NETASH_OS to check the signal, measure speed and see whether a busy connection is adding delay. I can save the reading with the site and compare it on my next visit.</p>
      <p className="hub-copy">In v4, sign in to sync private site records between phones. You can also join the Technician Hub by listing your name and specialty.</p>
      </div>
      <div className="screens">
        <div className="gallery-bar">
          <button className="prev-shot" aria-label="Previous screenshot">←</button>
          <span aria-live="polite" className="shot-title">01 / 05 · Speed &amp; latency</span>
          <button className="next-shot" aria-label="Next screenshot">→</button>
        </div>
        <div className="handset">
          {captures.map(([file,name],i)=><button key={file} className="capture" hidden={i!==0} aria-label={'Enlarge '+name}><img src={file==='workspace'?'/netash-showcase/workspace.jpg':'/netash-showcase/netash-showcase/'+file+'.webp'} alt={'NETASH_OS '+name} width="738" height="1600" loading="lazy" draggable="false"/></button>)}
        </div>
        <button className="open-shot">⤢ &nbsp; Enlarge screenshot</button>
        <small>Gallery includes earlier Android builds.</small>
        <dialog aria-label="Screenshot viewer">
          <div className="viewer-bar">
            <button className="prev-shot" aria-label="Previous image">←</button>
            <span className="shot-title" aria-live="polite"></span>
            <button className="next-shot" aria-label="Next image">→</button>
            <button className="zoom-shot" aria-pressed="false">Zoom in</button>
            <button className="close" aria-label="Close screenshot">×</button>
          </div>
          <div className="shot-scroll" tabIndex="0"><img alt=""/></div>
        </dialog>
      </div>
      <div className="picker" role="group" aria-label="Explore app features">
        {captures.map(([file,name,detail],i)=><button key={file} aria-pressed={i===0}><span>{name}</span><small>{detail}</small></button>)}
      </div>
      <div className="download">
        <p className="version">{fieldBuild?'Android 7+ · v4.0.0 field beta · 69.2 MB':'Android 7+ · v3.9.10 public beta · 59.67 MB'}</p>
        <div className="actions">
          <a className="primary" href={fieldBuild?fieldBuild.url:release+'download/v3.9.10-beta/app-release.apk'}>{fieldBuild?'Download v4 APK':'Download v3.9.10 APK'} <span aria-hidden="true">↓</span></a>
          <a className="plain" style={{border:'1px solid currentColor', borderRadius:24, padding:'0 16px', minHeight:46}} href={testFlight || requestBeta('iPhone')}>{testFlight?'iOS · Join TestFlight':'iOS · Request beta access'} <Arrow up/></a>
        </div>
        {!testFlight&&<p style={{fontSize:14,lineHeight:1.55,margin:'12px 0 4px'}}>iPhone testing opens later. The iOS button opens an email to {contact.email} to request an invitation.</p>}
        <div className="field-links">
          {!fieldBuild&&<a href={requestBeta('Android')}>Request Android v4 <Arrow up/></a>}
          <a href={'mailto:'+contact.email+'?subject=NETASH_OS%20v4%20release%20details&body=Please%20send%20me%20the%20NETASH_OS%20v4%20release%20details.'}>Email for release details <Arrow up/></a>
          <a href={release+(fieldBuild?'tag/v4.0.0-field.1':'tag/v3.9.10-beta')}>GitHub release notes <Arrow up/></a>
        </div>
        <details><summary>Installation &amp; file verification</summary>
          <p>Back up your data before updating. Compare the APK’s SHA-256 with the value below. Use only on networks you’re authorized to test.</p>
          <code>{fieldBuild?fieldBuild.sha256:'a9418c3662a3120d424dcd0302f16613234c2d137d7efc37f4044775beb941f0'}</code>
          <p>Open the APK on Android. If you enable installation from your browser, turn that permission off again afterward.</p>
        </details>
        <a className="utility" href={'mailto:'+contact.email+'?subject=NETASH_OS%20field%20feedback&body=App%20version%3A%20%0APhone%20and%20OS%3A%20%0AWhat%20I%20tried%3A%20%0AWhat%20happened%3A%20%0APlease%20remove%20private%20network%20and%20site%20details.'}>Send testing feedback <Arrow up/></a><br/>
        <a className="utility" href={contact.github+'/NETASH-UTILITY'}>View the web utility on GitHub <Arrow up/></a>
      </div>
    </div>
  </section>;
}
function Services(){
  return <section id="expertise" className="section wrap split">
    <div><p className="eyebrow">03 / Expertise</p><h2>Services<span>.</span></h2><p>From the first site survey to troubleshooting a live network.</p></div>
    <div className="services">{services.map(([name,copy],i)=><details key={name} name="service">
      <summary><span>0{i+1}</span>{name}</summary><p>{copy}</p>
    </details>)}</div>
  </section>;
}
function Field(){
  return <section id="experience" className="section wrap"><p className="eyebrow">04 / Experience</p>
    <h2>In the field<span>.</span></h2>
    <div className="work">
      <article><h3>ISP infrastructure</h3><p>Across three internet service providers, I’ve worked on fiber splicing, rigging and physical network deployment.</p></article>
      <article><h3>Institutional sites</h3><p>I’ve connected access points and cameras to the wired network, then configured the controllers and video recorders.</p></article>
      <article><h3>Field leadership</h3><p>As a lead technician, I plan the order of work, coordinate crews and supervise installations on site.</p></article>
    </div>
  </section>;
}
function About(){
  return <section id="about" className="section wrap split">
    <div><p className="eyebrow">05 / About me</p><h2>Behind NETASH<span>.</span></h2></div>
    <div><p>I’m Edwin Ashilaka Ouma, a networking professional based in Kenya. Most of my work starts at the physical layer, following a cable route, organizing a rack or tracking a fault back to a connection.</p>
    <p>That work shapes what I build in software. NETASH_OS brings the checks I rely on into one mobile toolkit.</p>
    <details className="guide"><summary><img src="/technician-avatar.png" width="52" height="52" alt="" loading="lazy"/>Explore with NETASH</summary>
    <div><a href="#projects">App &amp; downloads</a><a href="#equipment">Hardware Lab</a><a href="#expertise">Consultancy</a><a href="#contact">Get in touch</a></div></details></div>
  </section>;
}
function Contact(){
  return <section id="contact" className="section wrap">
    <p className="eyebrow">06 / Contact</p><h2>Let’s talk networks<span>.</span></h2>
    <p>Tell me about your site, what you’re building or the issue you’re trying to solve.</p>
    <div className="actions"><a className="primary" href={contact.chat}>WhatsApp <Arrow up/></a><a className="plain" href={'mailto:'+contact.email}>{contact.email} <Arrow up/></a></div>
  </section>;
}

export default function App(){
  const ref=useRef(null);
  useEffect(()=>enhance(ref.current),[]);
  return <div ref={ref} className="portfolio dark">
    <a className="skip" href="#home">Skip to content</a>
    <MatrixBackground/><Header/>
    <main><Hero/><Project/><div className="wrap"><EquipmentLab/></div><Services/><Field/><About/><Contact/></main>
    <footer className="wrap"><Logo/><small>© {new Date().getFullYear()} Edwin Ashilaka Ouma</small>
      <a href={contact.github}>GitHub <Arrow up/></a><a href="#home">Back to top ↑</a>
    </footer>
  </div>;
}

function enhance(root){
  const get=s=>root.querySelector(s);
  const all=s=>[...root.querySelectorAll(s)];
  const events=new AbortController();
  function on(element,event,fn){element.addEventListener(event,fn,{signal:events.signal});}
  const menu=get('.menu'),theme=get('.theme'),nav=get('#links');
  function toggle(open){
    nav.classList.toggle('open',open);
    menu.setAttribute('aria-expanded',String(open));
    menu.setAttribute('aria-label',open?'Close navigation':'Open navigation');
  }
  on(menu,'click',()=>toggle(!nav.classList.contains('open')));
  on(document,'click',e=>{if(!menu.contains(e.target))toggle(false);});
  on(document,'keydown',e=>{
    if(e.key==='Escape'&&nav.classList.contains('open')){toggle(false);menu.focus();}
  });
  function setMode(dark){
    root.classList.toggle('dark',dark);
    root.classList.toggle('light',!dark);
    theme.setAttribute('aria-label',dark?'Use light theme':'Use dark theme');
  }
  try{setMode(localStorage.getItem('netash-theme')!=='light');}catch{/* use default theme */}
  on(theme,'click',()=>{
    setMode(!root.classList.contains('dark'));
    try{localStorage.setItem('netash-theme',root.classList.contains('dark')?'dark':'light');}catch{/* private browsing */}
  });
  const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Nairobi',hour:'2-digit',minute:'2-digit'});
  const tick=()=>{get('.time').textContent=fmt.format(new Date())+' EAT';};
  tick();
  const clock=setInterval(tick,15000);
  const choices=all('.picker button'),images=all('.capture'),dialog=get('dialog');
  const big=dialog.querySelector('img'),pane=get('.shot-scroll'),zoom=get('.zoom-shot');
  let current=0;
  function magnify(large){
    pane.classList.toggle('magnified',large);
    zoom.textContent=large?'Fit screen':'Zoom in';
    zoom.setAttribute('aria-pressed',String(large));
    pane.scrollTo(large?(pane.scrollWidth-pane.clientWidth)/2:0,0);
  }
  function show(index){
    current=(index+images.length)%images.length;
    choices.forEach((button,i)=>{
      button.setAttribute('aria-pressed',String(i===current));
      images[i].hidden=i!==current;
    });
    const title=choices[current].querySelector('span').textContent;
    all('.shot-title').forEach(el=>{el.textContent=String(current+1).padStart(2,'0')+' / '+String(images.length).padStart(2,'0')+' · '+title;});
    if(dialog.open){
      const img=images[current].querySelector('img');
      big.src=img.src;
      big.alt=img.alt;
      magnify(false);
    }
  }
  function openShot(){dialog.showModal();show(current);}
  choices.forEach((el,i)=>on(el,'click',()=>{
    show(i);
    if(window.matchMedia('(max-width:700px)').matches)get('.gallery-bar').scrollIntoView({block:'start'});
  }));
  images.forEach(el=>on(el,'click',openShot));
  on(get('.open-shot'),'click',openShot);
  all('.prev-shot').forEach(el=>on(el,'click',()=>show(current-1)));
  all('.next-shot').forEach(el=>on(el,'click',()=>show(current+1)));
  on(zoom,'click',()=>magnify(!pane.classList.contains('magnified')));
  on(big,'click',()=>zoom.click());
  on(dialog,'click',e=>{if(e.target===pane||e.target===dialog||e.target.closest('.close'))dialog.close();});
  on(get('.project'),'keydown',e=>{
    if(dialog.open&&pane.classList.contains('magnified'))return;
    if(!e.target.closest('.screens,.picker'))return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();
      show(current+(e.key==='ArrowRight'?1:-1));
      if(e.target.closest('.picker'))choices[current].focus();
      else if(e.target.closest('.capture'))images[current].focus();
    }
  });
  for(const surface of [get('.handset'),pane]){
    let start=null;
    on(surface,'touchstart',e=>{start=e.touches.length===1?e.touches[0]:null;});
    on(surface,'touchcancel',()=>{start=null;});
    on(surface,'touchend',e=>{
      if(!start||surface.classList.contains('magnified'))return;
      const end=e.changedTouches[0],dx=end.clientX-start.clientX,dy=end.clientY-start.clientY;
      start=null;
      if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5){
        if(e.cancelable)e.preventDefault();
        show(current+(dx<0?1:-1));
      }
    });
  }
  show(0);
  const sections=all('main section[id]');
  function track(){
    const active=sections.filter(s=>s.getBoundingClientRect().top<window.innerHeight*.34).pop();
    for(const a of all('#links a')){
      if(a.hash==='#'+active?.id)a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    }
  }
  on(window,'scroll',track);
  on(window,'resize',track);
  track();
  return ()=>{clearInterval(clock);events.abort();};
}
