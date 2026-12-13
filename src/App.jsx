import React, { useState } from 'react';
import { FaGithub, FaWhatsapp, FaEnvelope, FaSun, FaMoon, FaNetworkWired, FaWifi, FaCode, FaServer, FaArrowRight, FaDownload } from 'react-icons/fa';
import './App.css';
import TechnicianAvatar from './TechnicianAvatar';
import EquipmentLab from './EquipmentLab';
import MatrixBackground from './MatrixBackground';

const profile = { imagePath: "/avatar-clean.jpg", email: "ashilakaedwin@gmail.com", whatsapp: "254769058951" };

const skills = [
  { title: 'Network infrastructure', icon: FaNetworkWired, detail: 'IP addressing, switching, routing and connectivity troubleshooting.' },
  { title: 'Wireless networking', icon: FaWifi, detail: 'Wireless connectivity, access points and network diagnostics.' },
  { title: 'Technical troubleshooting', icon: FaServer, detail: 'Practical diagnosis of connectivity and infrastructure issues.' },
  { title: 'Software development', icon: FaCode, detail: 'Building practical utilities for networking and everyday technical work.' },
];
const projects = [
  ['TIA Clinic Showcase', 'React · Tailwind · Vite', 'A web interface project.'],
  ['WhatsApp Automation', 'Python · Django · API', 'A messaging automation project.'],
  ['DataBasedIndex', 'Django · Celery · AI', 'A content and web publishing project.'],
];
const screens = [['diagnostics','Live diagnostics'],['recon','Deep Recon'],['tools','Networking tools'],['dashboard','Dashboard']];
function AppShowcase(){
 const [index,setIndex]=useState(0);
 const [file,label]=screens[index];
 const path='/netash-showcase/netash-showcase/'+file+'.webp';
 return <figure style={{margin:0,minWidth:0,textAlign:'center'}}>
 <a href={path} target="_blank" rel="noopener noreferrer" aria-label={'Open full screenshot: '+label} style={{display:'block',width:'min(100%, 260px)',margin:'auto',padding:7,background:'#171b22',borderRadius:25,boxShadow:'0 18px 48px #0005'}}><img key={file} src={path} alt={'Actual NETASH_OS '+label+' screenshot'} style={{display:'block',width:'100%',height:'auto',borderRadius:19}}/></a>
 <figcaption style={{margin:'12px 0'}} aria-live="polite">{label} · {index+1} / {screens.length}</figcaption>
 <div style={{display:'flex',flexWrap:'wrap',justifyContent:'center',gap:8}}>{screens.map(([id,name],i)=><button key={id} type="button" aria-pressed={i===index} onClick={()=>setIndex(i)} style={{padding:'8px 10px',border:0,borderRadius:8,background:i===index?'#00cfe5':'var(--panel)',color:i===index?'#091016':'inherit',cursor:'pointer',fontSize:12}}>{name}</button>)}</div>
 <p className="muted" style={{fontSize:12}}>Actual app captures · tap image to enlarge · network identifiers masked</p>
 </figure>;
}

export default function App() {
  const [dark, setDark] = useState(true);
  const [selected, setSelected] = useState(0);
  const [menu, setMenu] = useState(false);
  return <div className={'portfolio '+(dark?'dark':'light')}>
    <MatrixBackground isDarkMode={dark}/><TechnicianAvatar/><header className="site-header"><div className="shell nav">
      <a className="brand" href="#home">ASHILAKA<span>.</span></a>
      <button className="menu-toggle" aria-expanded={menu} onClick={()=>setMenu(!menu)}>Menu</button>
      <nav className={menu?'open':''} aria-label="Main navigation">{['Home','Expertise','Equipment','Projects','About','Contact'].map(n=><a key={n} href={'#'+n.toLowerCase()} onClick={()=>setMenu(false)}>{n}</a>)}</nav>
      <button className="theme-toggle" aria-label={dark?'Use light theme':'Use dark theme'} onClick={()=>setDark(!dark)}>{dark?<FaSun/>:<FaMoon/>}</button>
    </div></header>
    <main className="shell">
      <section id="home" className="hero">
        <div><p className="eyebrow">NETWORKING / TECHNOLOGY / DEVELOPMENT</p><h1>Hi, I'm Edwin<br/>Ashilaka<span>.</span></h1><h2>Networking technician & developer.</h2><p className="intro">I work with networks, troubleshoot connectivity and build practical software solutions. I enjoy understanding how systems connect and making technology work better.</p><div className="actions"><a className="primary" href="#projects">Explore my work <FaArrowRight/></a><a className="secondary" href="#contact">Get in touch</a></div><div className="social"><a href="https://github.com/CaLLmeeDdY" aria-label="GitHub"><FaGithub/></a><a href={'https://wa.me/'+profile.whatsapp} aria-label="WhatsApp"><FaWhatsapp/></a><a href={'mailto:'+profile.email} aria-label="Email"><FaEnvelope/></a></div></div>
        <figure className="portrait"><img src={profile.imagePath} alt="Edwin Ashilaka" width="800" height="800"/><figcaption><strong>Edwin Ashilaka</strong><span>Networking · Development</span></figcaption></figure>
      </section>
      <section id="expertise" className="section"><p className="eyebrow">01 / EXPERTISE</p><h2>What I work with.</h2><div className="expertise"><div className="skill-list">{skills.map((s,i)=><button key={s.title} className={selected===i?'selected':''} aria-pressed={selected===i} onClick={()=>setSelected(i)}><s.icon/> {s.title}<FaArrowRight/></button>)}</div><div className="network-panel"><svg viewBox="0 0 320 160" role="img" aria-label="Illustrative network topology"><path d="M160 30V78M160 78H55V125M160 78H265V125M160 78V125" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="5 5"/>{[[160,30],[160,78],[55,125],[160,125],[265,125]].map(([x,y],i)=><g key={i}><rect x={x-23} y={y-12} width="46" height="24" rx="5" fill="var(--panel)" stroke="currentColor"/><circle cx={x-13} cy={y} r="3" fill="currentColor"/><path d={'M'+(x-5)+' '+y+'h18'} stroke="currentColor"/></g>)}</svg><h3>{skills[selected].title}</h3><p>{skills[selected].detail}</p></div></div></section>
      <EquipmentLab/><section id="projects" className="section"><p className="eyebrow">02 / SELECTED WORK</p><h2>Projects.</h2><article className="featured"><AppShowcase/><div><p className="eyebrow">FEATURED PROJECT</p><h3>NETASH_OS</h3><p>A mobile network diagnostic toolkit built with Flutter and Dart, bringing connectivity testing and practical networking utilities together.</p><p className="status">Public Beta · v3.9.10 · Android 7+ · 59.67 MB</p><p>Speed tests, ping, traceroute, Deep Recon, Wi-Fi analysis, subnet calculation and Wake-on-LAN.</p><div className="actions"><a className="primary" href="https://github.com/CaLLmeeDdY/ashilaka-portfolio-/releases/download/v3.9.10-beta/app-release.apk">Download APK <FaDownload/></a><a className="secondary" href="https://github.com/CaLLmeeDdY/ashilaka-portfolio-/releases/tag/v3.9.10-beta">Release details <FaArrowRight/></a></div><p className="muted">Digitally signed by NETASH. Early beta: some features may need further testing. Use network tools only on authorized networks.</p><details><summary>Installation &amp; file verification</summary><p>Download the APK on Android, open it, and allow installation from your browser if prompted. Disable that permission again after installation. Future updates should use the same signing key.</p><p>SHA-256: <code style={{overflowWrap:"anywhere"}}>a9418c3662a3120d424dcd0302f16613234c2d137d7efc37f4044775beb941f0</code></p></details><p><a className="secondary" href="https://github.com/CaLLmeeDdY/NETASH-UTILITY">Related web utility <FaArrowRight/></a></p></div></article><div className="project-grid">{projects.map(([name,stack,description])=><article key={name}><FaCode/><h3>{name}</h3><small>{stack}</small><p>{description}</p></article>)}</div></section>
      <section id="about" className="section about"><p className="eyebrow">03 / ABOUT</p><h2>A little about me.</h2><p>I'm a networking technician with an interest in software development and practical technology. NETASH is where I explore tools that help make technical work easier.</p></section>
      <section id="contact" className="section contact"><p className="eyebrow">04 / CONTACT</p><h2>Let's connect.</h2><p>Have a project or want to discuss networking and technology?</p><div className="actions"><a className="primary" href={'mailto:'+profile.email}><FaEnvelope/> Email me</a><a className="secondary" href={'https://wa.me/'+profile.whatsapp}><FaWhatsapp/> WhatsApp</a></div></section>
    </main><footer className="shell footer">© {new Date().getFullYear()} Edwin Ashilaka <span>NETASH</span></footer>
  </div>;
}
