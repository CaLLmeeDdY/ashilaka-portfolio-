import React, { useState } from 'react';
import { FaGithub, FaWhatsapp, FaEnvelope, FaSun, FaMoon, FaNetworkWired, FaWifi, FaCode, FaServer, FaArrowRight, FaDownload, FaVideo, FaUsers, FaTools } from 'react-icons/fa';
import './App.css';
import TechnicianAvatar from './TechnicianAvatar';
import EquipmentLab from './EquipmentLab';
import MatrixBackground from './MatrixBackground';

const profile = { imagePath: "/avatar-clean.jpg", email: "ashilakaedwin@gmail.com", whatsapp: "254769058951" };

const skills = [
  { title: 'Physical network infrastructure', icon: FaNetworkWired, detail: 'Physical topology planning, structured cabling, rack organization, ODF management and equipment deployment.' },
  { title: 'Fiber optics & rigging', icon: FaTools, detail: 'Hands-on fiber optic splicing, rigging, fiber deployment and physical infrastructure maintenance.' },
  { title: 'Wireless systems & controllers', icon: FaWifi, detail: 'Access point installation and configuration, wireless controller management and connectivity troubleshooting.' },
  { title: 'CCTV & surveillance', icon: FaVideo, detail: 'Institutional CCTV installations, NVR and DVR configuration, surveillance system management and troubleshooting.' },
  { title: 'Network operations', icon: FaServer, detail: 'Practical network configuration, MikroTik system management, fault diagnosis and operational support.' },
  { title: 'Technical leadership', icon: FaUsers, detail: 'Project planning, team building, field coordination and leading technical teams through infrastructure deployments.' },
  { title: 'Software development', icon: FaCode, detail: 'Creating practical networking applications and diagnostic utilities under the NETASH brand.' },
];
skills.splice(5,0,{title:'Network & ICT consultancy',icon:FaUsers,detail:'Practical guidance on network planning, infrastructure assessments, equipment selection and improving existing systems.'});
const servicePoints=[['Physical topology planning','Structured cabling, racks and ODFs','Equipment deployment'],['Fiber splicing','Rigging and cable routing','Infrastructure maintenance'],['Access point configuration','Controller management','Connectivity troubleshooting'],['Institutional CCTV installations','NVR and DVR configuration','System maintenance'],['MikroTik system management','Fault diagnosis','Operational support'],['Infrastructure assessment','Equipment recommendations','Deployment planning'],['Project planning','Team building','Field supervision'],['NETASH_OS diagnostics','Networking utilities','Web development']];
const mediaNames=['infrastructure','fiber','wireless','cctv','operations','consultancy','leadership','software'];
function ExpertiseDetail({index}){
 const skill=skills[index];
 const [failed,setFailed]=useState(false);
 const [video,setVideo]=useState(false);
 const [videoFailed,setVideoFailed]=useState(false);
 const base='/expertise/'+mediaNames[index];
 return <div className="network-panel" aria-live="polite">
 {video&&!videoFailed?<video controls playsInline preload="metadata" src={base+'.mp4'} onError={()=>{setVideoFailed(true);setVideo(false)}} style={{width:'100%',borderRadius:10}}/>:!failed?<img src={base+'.webp'} alt={skill.title+' illustration'} onError={()=>setFailed(true)} loading="lazy" style={{width:'100%',aspectRatio:'16/9',objectFit:'cover',borderRadius:10}}/>:index===7?<img src="/netash-showcase/netash-showcase/recon.webp" alt="NETASH_OS app screenshot" style={{width:'100%',height:220,objectFit:'contain'}}/>:<skill.icon style={{fontSize:36,color:'var(--accent)'}}/>}
 <h3>{skill.title}</h3><p>{skill.detail}</p><ul style={{paddingLeft:20,color:'var(--muted)'}}>{servicePoints[index].map(p=><li key={p}>{p}</li>)}</ul>
 {!failed&&!videoFailed&&<button className="secondary" onClick={()=>setVideo(!video)}>{video?'View photo':'View video'}</button>}
 <div className="actions"><a className="primary" href={'https://wa.me/'+profile.whatsapp+'?text='+encodeURIComponent('Hello Edwin, I would like to discuss '+skill.title)}>Discuss this service <FaArrowRight/></a></div></div>;
}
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
      <nav className={menu?'open':''} aria-label="Main navigation">{['Home','Expertise','Experience','Equipment','Projects','About','Contact'].map(n=><a key={n} href={'#'+n.toLowerCase()} onClick={()=>setMenu(false)}>{n}</a>)}</nav>
      <button className="theme-toggle" aria-label={dark?'Use light theme':'Use dark theme'} onClick={()=>setDark(!dark)}>{dark?<FaSun/>:<FaMoon/>}</button>
    </div></header>
    <main className="shell">
      <section id="home" className="hero">
        <div><p className="eyebrow">INFRASTRUCTURE / LEADERSHIP / INNOVATION</p><h1>Hi, I'm Edwin<br/>Ashilaka Ouma<span>.</span></h1><h2>Lead Network Technician, ICT Consultant & Developer.</h2><p className="intro">An experienced networking professional specializing in physical network infrastructure, fiber optics, wireless systems and CCTV. I bring together hands-on field expertise, technical leadership and practical software innovation.</p><div className="actions"><a className="primary" href="#projects">Explore my work <FaArrowRight/></a><a className="secondary" href="#contact">Get in touch</a></div><div className="social"><a href="https://github.com/CaLLmeeDdY" aria-label="GitHub"><FaGithub/></a><a href={'https://wa.me/'+profile.whatsapp} aria-label="WhatsApp"><FaWhatsapp/></a><a href={'mailto:'+profile.email} aria-label="Email"><FaEnvelope/></a></div></div>
        <figure className="portrait"><img src={profile.imagePath} alt="Edwin Ashilaka Ouma" width="800" height="800"/><figcaption><strong>Edwin Ashilaka Ouma</strong><span>ICT Infrastructure · Technical Leadership</span></figcaption></figure>
      </section>
      <section id="expertise" className="section"><p className="eyebrow">01 / EXPERTISE</p><h2>What I can do for you.</h2><p>Explore my field expertise, consultancy and technical services.</p><div className="expertise"><div className="skill-list">{skills.map((s,i)=><button key={s.title} className={selected===i?'selected':''} aria-pressed={selected===i} onClick={()=>setSelected(i)}><s.icon/> {s.title}<FaArrowRight/></button>)}</div><ExpertiseDetail key={selected} index={selected}/></div></section>
      <section id="experience" className="section"><p className="eyebrow">02 / FIELD EXPERIENCE</p><h2>Built in the field.</h2><p>Practical experience across three internet service providers and institutional network and surveillance installations.</p><div className="project-grid"><article><FaNetworkWired/><h3>ISP infrastructure</h3><p>Hands-on experience with physical network deployment, fiber splicing, rigging and infrastructure management.</p></article><article><FaVideo/><h3>Institutional installations</h3><p>Network topology, wireless access points, controllers and CCTV systems, from physical installation to configuration.</p></article><article><FaUsers/><h3>Technical leadership</h3><p>Planning projects, building teams and coordinating field operations as a lead technician.</p></article></div></section><EquipmentLab/><section id="projects" className="section"><p className="eyebrow">03 / SELECTED WORK</p><h2>Projects.</h2><article className="featured"><AppShowcase/><div><p className="eyebrow">FEATURED PROJECT</p><h3>NETASH_OS</h3><p>Built by a technician, for technicians. NETASH_OS is a mobile network diagnostics toolkit inspired by real field challenges, bringing essential connectivity testing and troubleshooting utilities together.</p><p className="status">Public Beta · v3.9.10 · Android 7+ · 59.67 MB</p><p>Speed tests, ping, traceroute, Deep Recon, Wi-Fi analysis, subnet calculation and Wake-on-LAN.</p><div className="actions"><a className="primary" href="https://github.com/CaLLmeeDdY/ashilaka-portfolio-/releases/download/v3.9.10-beta/app-release.apk">Download APK <FaDownload/></a><a className="secondary" href="https://github.com/CaLLmeeDdY/ashilaka-portfolio-/releases/tag/v3.9.10-beta">Release details <FaArrowRight/></a></div><p className="muted">Digitally signed by NETASH. Early beta: some features may need further testing. Use network tools only on authorized networks.</p><details><summary>Installation &amp; file verification</summary><p>Download the APK on Android, open it, and allow installation from your browser if prompted. Disable that permission again after installation. Future updates should use the same signing key.</p><p>SHA-256: <code style={{overflowWrap:"anywhere"}}>a9418c3662a3120d424dcd0302f16613234c2d137d7efc37f4044775beb941f0</code></p></details><p><a className="secondary" href="https://github.com/CaLLmeeDdY/NETASH-UTILITY">Related web utility <FaArrowRight/></a></p></div></article><div className="project-grid">{projects.map(([name,stack,description])=><article key={name}><FaCode/><h3>{name}</h3><small>{stack}</small><p>{description}</p></article>)}</div></section>
      <section id="about" className="section about"><p className="eyebrow">04 / ABOUT</p><h2>Infrastructure is my profession. Innovation is my passion.</h2><p>I'm Edwin Ashilaka Ouma, an experienced networking professional based in Kenya. My background spans ISP operations and institutional installations, with particular strength in the physical layer of networking: fiber splicing, rigging, rack and ODF management, topology planning and equipment deployment.</p><p>I also configure and manage wireless access points, controllers, network systems and CCTV equipment, including NVRs and DVRs. As a lead technician, I value careful planning, teamwork and reliable execution.</p><p>Through NETASH, I bring my field experience into software development, creating practical tools that help technicians work more efficiently.</p><h3>Plan with precision. Build with purpose. Lead by example.</h3><p>NETASH — Where infrastructure meets innovation.</p></section>
      <section id="contact" className="section contact"><p className="eyebrow">05 / CONTACT</p><h2>Let's connect.</h2><p>Need help with ICT consultancy, network infrastructure, fiber optics, wireless systems, CCTV or a technical project? Let's discuss how we can work together.</p><div className="actions"><a className="primary" href={'mailto:'+profile.email}><FaEnvelope/> Email me</a><a className="secondary" href={'https://wa.me/'+profile.whatsapp}><FaWhatsapp/> WhatsApp</a></div></section>
    </main><footer className="shell footer">© {new Date().getFullYear()} Edwin Ashilaka Ouma <span>NETASH</span></footer>
  </div>;
}
