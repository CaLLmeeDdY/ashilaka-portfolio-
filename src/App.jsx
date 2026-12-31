import Quote from "./Quote";
import "./field-release.css";
import HubPreview from "./HubPreview";
import { Blocks, PageLinks } from "./Blocks";
import FieldNotes from "./FieldNotes";
import { portfolioChoices, isPinnedAndroid } from "./publishedAndroid";
import { androidAbi, smallest } from "./androidChoice.js";
import { useState, useEffect, useLayoutEffect, useRef } from "react";
import MatrixBackground from "./MatrixBackground";
import EquipmentLab from "./EquipmentLab";
import "./App.css";
import StudioShowcase from "./StudioShowcase";

import { original, links } from "./data";
import { safe, photo } from "./store";
const pages = [
  ["Wi-Fi", "Start beside the router, then check the room where the signal drops. Compare the two readings in dBm.", "/netash-showcase/netash-showcase/dashboard.webp", "Wi-Fi signal and gateway on the NETASH dashboard"],
  ["Technician Hub", "When you need a second opinion, find a technician by expertise and send a message.", "/field-notes/hub.webp", "Technician Hub tools and messages"],
  ["Cable guide", "Before you crimp the second end, check which wiring order you used on the first.", "/field-notes/fibre.webp", "Network cabling reference"]
];
function FieldAlbum(){
  const [index, setIndex] = useState(0);
  const dialog = useRef(null), start = useRef(null);
  const [title,tip,image,alt] = pages[index];
  const step = n => setIndex(i => (i+n+pages.length)%pages.length);
  const controls = <div role="group" aria-label="Choose an app screen" style={{display:"flex",flexWrap:"wrap",justifyContent:"center",gap:"0 14px"}}>
    {pages.map(([name],i) => <button type="button" key={name} aria-pressed={i===index}
      onClick={()=>setIndex(i)} style={{background:"transparent",color:"inherit",border:0,
      borderBottom:i===index?"2px solid currentColor":"2px solid transparent",
      padding:"10px 0",minHeight:44,cursor:"pointer",fontSize:"0.88rem",fontWeight:i===index?700:400}}>
      {name}
    </button>)}
  </div>;
  return <section id="speed-preview" aria-label="Inside NETASH_OS" tabIndex={0}
    onKeyDown={e=>{if(["ArrowRight","ArrowLeft"].includes(e.key)){e.preventDefault();step(e.key==="ArrowRight"?1:-1)}}}
    onTouchStart={e=>{start.current=e.touches.length===1?e.touches[0]:null}}
    onTouchCancel={()=>{start.current=null}}
    onTouchEnd={e=>{const p=start.current;start.current=null;if(!p)return;const dx=e.changedTouches[0].clientX-p.clientX,dy=e.changedTouches[0].clientY-p.clientY;if(Math.abs(dx)>36&&Math.abs(dx)>Math.abs(dy)*1.4)step(dx<0?1:-1)}}>
    {controls}
    <div className="folio-stage">
      <button className="folio-page" type="button" onClick={()=>dialog.current.showModal()} aria-label={"Enlarge "+title}>
        <img key={index} style={{animation:'none',transform:'none'}} loading="lazy" draggable="false" src={image} alt={alt}/>
        <span aria-hidden="true">Enlarge ↗</span>
      </button>
    </div>
    <p className="folio-tip" aria-live="polite">{tip}</p>
    <small>Screens from earlier Android versions</small>
    <dialog aria-label="Enlarged app screen" ref={dialog} onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}>
      <div className="folio-heading">
        <span aria-live="polite">{title} · {index+1} of {pages.length}</span>
        <button className="folio-close" type="button" onClick={()=>dialog.current.close()}>Close ×</button>
      </div>
      <img src={image} loading="lazy" alt={alt}/>{controls}
    </dialog>
  </section>;
}

function seasonAt(now) {
  if (now < Date.parse("2026-12-20T00:00:00+03:00") || now >= Date.parse("2027-01-07T00:00:00+03:00")) return "";
  return now < Date.parse("2027-01-01T00:00:00+03:00") ? "christmas" : "newyear";
}

function Festive({ download = false }) {
  const [season, setSeason] = useState(() => seasonAt(Date.now()));
  const [paused, setPaused] = useState(false);
  const [closed, setClosed] = useState(() => {
    try { return sessionStorage.getItem("netash.festive.2026") === "closed"; } catch { return false; }
  });
  useEffect(() => {
    if (!season || closed) return;
    const refresh = () => setSeason(seasonAt(Date.now()));
    const next = season === "christmas" ? "2027-01-01" : "2027-01-07";
    const timer = setTimeout(refresh, Math.max(1, Date.parse(next + "T00:00:00+03:00") - Date.now()));
    document.addEventListener("visibilitychange", refresh);
    return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", refresh); };
  }, [season, closed]);
  if (!season || closed) return null;
  const wish = season === "christmas" ? "Merry Christmas & Happy New Year!" : "Happy New Year, 2027!";
  if (download) return <p className="gift-thanks">✦ {wish} Thank you for taking NETASH_OS into the field.</p>;
  return (
    <aside className="wrap winter-net" aria-label="Season’s greetings">
      <div className="winter-sky" aria-hidden="true" hidden={paused}>
        {Array.from({length:36}, (_,i) => <i key={i} style={{left: (i*37%100)+"%", animationDelay: -(i*13%23)+"s",animationDuration: (12+i%12)+"s"}} />)}
      </div>
      <svg className="winter-tree" viewBox="0 0 80 90" aria-hidden="true">
        <path fill="none" stroke="#70ead7" strokeWidth="2" strokeLinejoin="round" d="M40 19V82M40 20 24 36H56L40 20M34 37 15 54H65L46 37M29 55 7 73H73L51 55M30 82H50"/>
        <path fill="#ffdc89" d="m40 0 3 8 9 3-9 3-3 8-3-8-9-3 9-3z"/>
        {[[24,36],[56,36],[15,54],[65,54],[7,73],[73,73],[40,54]].map(([x,y],i)=><circle key={x} cx={x} cy={y} r="3.8" fill={["#ffdc89","#ff8889","#93fff2"][i%3]}/>)}
      </svg>
      <div className="winter-copy">
        <strong>{wish}</strong>
        <span>{season === "christmas" ? "From Edwin & NETASH, thank you for keeping Kenya connected." : "Here’s to the people who keep us connected. With thanks from Edwin & NETASH."}</span>
      </div>
      <div className="winter-controls">
        <button type="button" onClick={()=>setPaused(!paused)}>{paused ? "Let it snow" : "Pause snow"}</button>
        <button type="button" aria-label="Dismiss festive greeting and snow" onClick={()=>{
          setClosed(true);
          try { sessionStorage.setItem("netash.festive.2026","closed"); } catch { /* Session storage is optional. */ }
        }}>×</button>
      </div>
    </aside>
  );
}

export default function App({ data = original }) {
  const [downloads, setDownloads] = useState(() => portfolioChoices(null));
  const [abi, setAbi] = useState(null);
  const d = { ...original, ...data },
    contact = d,
    // Published Studio documents can still contain a previous official link.
    official = [
      original.url,
      "https://github.com/CaLLmeeDdY/ashilaka-portfolio-/releases/download/v4.1.3/NETASH_OS-4.1.3-4113.apk",
      "https://github.com/CaLLmeeDdY/ashilaka-portfolio-/releases/download/v4.1.0/NETASH_OS-4.1.0-4101.apk",
      "https://github.com/CaLLmeeDdY/ashilaka-portfolio-/releases/download/v4.1.1/NETASH_OS-4.1.1-4111.apk",
      "https://github.com/CaLLmeeDdY/ashilaka-portfolio-/releases/download/v4.0.0-field.1/NETASH_OS-4.0.0-4000.apk",
      "https://github.com/CaLLmeeDdY/ashilaka-portfolio-/releases/download/v4.0.2-field.1/NETASH_OS-4.0.2-4002.apk",
    ].includes(d.url) || isPinnedAndroid(d.url),
    fieldBuild = official ? smallest(downloads,abi) : d,
    betaRequest = original.chat + "?text=" + encodeURIComponent(
      "Hi Edwin, I'd like to request beta access to NETASH_OS for iPhone. Please let me know when testing opens."
    ),
    services = d.services,
    captures = [
      [
        "field-map",
        "Site map",
        "Find a saved site and open directions.",
        "/field-map.svg",
      ],
      [
        "field-reading",
        "Wi-Fi readings",
        "Save signal strength and notes at each location.",
        "/field-reading.svg",
      ],
      ...(d.captures || []).map(([file, name, detail], i) => [
        file,
        file === "workspace" && name === "Field Sites"
          ? "Field Sites · Sign-in"
          : name,
        (official && ({diagnostics:"Measure download, upload and delay.",dashboard:"Compare signal strength, gateway and local IP. Use Ping to watch for delay and packet loss.",workspace:"Save locations, Wi-Fi readings and notes for your next visit, even offline.",recon:"See which devices respond on your network.",tools:"Use Trace to follow the network path. Compare saved results before and after a repair."})[file]) || detail,
        photo(d.photos?.[i]) ||
          (file === "workspace"
            ? "/netash-showcase/workspace.jpg"
            : "/netash-showcase/netash-showcase/" + file + ".webp"),
      ]),
    ];
  const visible = (k) => !d.hidden.includes(k);
  function Arrow({ up = false }) {
    return (
      <svg
        viewBox="0 0 24 24"
        width="19"
        height="19"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <path
          transform={up ? "rotate(-45 12 12)" : undefined}
          d="M3 12h17m-7-7 7 7-7 7"
        />
      </svg>
    );
  }
  function Logo() {
    return (
      <a className="logo" href="#home" aria-label="NETASH home">
        <svg viewBox="0 0 38 36" width="34" height="32" aria-hidden="true">
          <path
            fill="currentColor"
            d="M0 31 9 5h6l8 15 5-15h8l-9 26h-6l-8-15-5 15Z"
          />
        </svg>
        NETASH
      </a>
    );
  }
  // Preserve the DOM nodes enhanced below when the Android feed resolves.
  function renderHeader() {
    return (
      <header>
        <div className="wrap top">
          <Logo />
          <nav id="links" aria-label="Portfolio">
            {links
              .filter((l) => visible(l.toLowerCase()))
              .sort(
                (a, b) =>
                  d.order.indexOf(a.toLowerCase()) -
                  d.order.indexOf(b.toLowerCase()),
              )
              .map((l) => (
                <a key={l} href={"#" + l.toLowerCase()}>
                  {l}
                </a>
              ))}
          </nav>
          <div className="utilities">
            <button
              className="theme"
              type="button"
              aria-label="Use light theme"
            >
              <svg
                width="21"
                height="21"
                viewBox="0 0 24 24"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              >
                <g className="sun">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2" />
                </g>
                <path
                  className="moon"
                  d="M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z"
                />
              </svg>
            </button>
            <a className="connect" href="#contact">
              Contact <Arrow up />
            </a>
            <button
              className="menu"
              aria-expanded="false"
              aria-controls="links"
              aria-label="Open navigation"
            >
              <i />
              <i />
            </button>
          </div>
        </div>
      </header>
    );
  }
  function renderHero() {
    return (
      <section className="hero wrap" id="home">
        <div className="headline">
          <p className="eyebrow">
            <span className="signal" /> {d.location} <span className="time" />
          </p>
          <h1 className="netash-word">NETASH<span>.</span></h1>
          <p className="netash-person">{d.first} {d.last}</p>
          <p className="role" data-edit="role">
            {d.role}
          </p>
          <p className="intro" data-edit="intro">
            {d.intro}
          </p>
          <div className="actions">
            <a className="primary" href="#contact">Get a quote <Arrow up /></a>
            {visible("expertise") && <a className="plain" href="#expertise">Services <Arrow /></a>}
          </div>
          {visible("projects") && (
            <div className="netash-products">
              <a href="#studio"><small>Build a website</small>NETASH Studio <Arrow up /></a>
              <a href="#android-release"><small>Get the app</small>NETASH_OS <Arrow up /></a>
            </div>
          )}
        </div>
        <figure className={"portrait" + (d.portrait === "/avatar-clean.jpg" ? " edwin-photo" : "")}>
          <svg width="0" height="0" aria-hidden="true" style={{position:"absolute"}}>
            <defs>
              <clipPath id="netash-silhouette" clipPathUnits="objectBoundingBox">
                <path transform="scale(.0009765625 .000651041667)" d="M0 1536V1208 Q16 1049 160 997 L295 921 336 849 335 805 Q245 700 242 471 L225 441 226 403 244 388 Q266 297 351 232 Q395 120 536 131 Q640 136 712 261 Q812 409 794 551 Q835 547 797 680 Q778 730 741 711 L718 802 Q785 800 806 872 L856 896 1024 966 V1536Z"/>
              </clipPath>
            </defs>
          </svg>
          <div className="orb" aria-hidden="true" />
          <svg className="orbit" viewBox="0 0 500 500" aria-hidden="true">
            <circle
              cx="250"
              cy="250"
              r="241"
              strokeDasharray="1 8"
              strokeWidth="6"
            />
            <circle cx="250" cy="250" r="226" strokeWidth=".6" />
            <path d="M9 250h22m438 0h22M250 9v22m0 438v22" />
            <circle cx="410" cy="90" r="5" fill="currentColor" />
          </svg>
          <svg className="halo-track" viewBox="0 0 500 500" aria-hidden="true">
            <circle cx="250" cy="250" r="212" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="118 18 4 15 34 477"/>
            <circle cx="250" cy="38" r="4" fill="currentColor"/>
            <circle cx="250" cy="462" r="4" fill="currentColor"/>
          </svg>
          <img
            src={photo(d.portrait)}
            srcSet={d.portrait === "/avatar-clean.jpg" && import.meta.env.VITE_STAGE_IMAGES === "yes"
              ? "/portrait-480.webp 480w, /portrait-960.webp 960w" : undefined}
            sizes="(max-width: 640px) 88vw, 480px"
            width="1024"
            height="1536"
            alt={d.first + " " + d.last}
            fetchPriority="high"
          />
        </figure>
      </section>
    );
  }
  function renderProject() {
    return (
      <section id="projects" className="section wrap">
        <div className="work-index">
          <p className="eyebrow">01 / NETASH products</p>
          <a href="#studio">Website studio ↓</a>
          <a href="#netash-os">Android app ↓</a>
          <a href="#technician-hub" onClick={() => { const hub = ref.current?.querySelector("#technician-hub"); if (hub) hub.open = true; }}>Technician Hub ↓</a>
        </div>
        <StudioShowcase chat={d.chat} />
        {official && <p className="os-links"><a href="/netash-studio.html">Explore Studio and sign in →</a></p>}
        <div id="netash-os" className="project">
          <div className="project-intro">
            <p className="eyebrow">Android / Field diagnostics</p>
            <h2>
              NETASH<span>_</span>OS
            </h2>
            <p>{official ? "“The Wi-Fi is fine here, but it keeps dropping in the back room.” That’s where I start a speed test." : d.work}</p>
            <p className="hub-copy">{official ? "I built NETASH_OS to check the signal, test both download and upload, and save the numbers for the next visit. Sign in with Google or email to get started." : d.hub}</p>
            {official && (
              <p className="version" aria-live="polite" style={{fontSize:14,lineHeight:1.6,overflowWrap:"anywhere"}}>
                {fieldBuild.version}{fieldBuild.abi === "universal" ? " · Universal APK" : ""}
              </p>
            )}
            <div className="field-entry" id="android-release">
              <a className="field-get" href={safe(fieldBuild.url)}>{fieldBuild.button} <span aria-hidden="true">↓</span></a>
              {official && <a href="#field-notes">Read the field guides ↓</a>}

              {official && <a href="#speed-preview">See inside the app →</a>}
              <a href="#technician-hub" onClick={() => { const hub = ref.current?.querySelector("#technician-hub"); if (hub) hub.open = true; }}>Explore Technician’s Hub</a>
            </div>
          </div>
          {official ? <FieldAlbum/> : <>
          <div className="screens">
            <div className="gallery-bar">
              <button className="prev-shot" aria-label="Previous screenshot">
                ←
              </button>
              <span aria-live="polite" className="shot-title">
                01 / {String(captures.length).padStart(2, "0")} ·{" "}
                {captures[0][1]}
              </span>
              <button className="next-shot" aria-label="Next screenshot">
                →
              </button>
            </div>
            <div className="handset">
              {captures.map(([file, name, , src], i) => (
                <button
                  key={file}
                  className="capture"
                  hidden={i !== 0}
                  aria-label={"Enlarge " + name}
                >
                  <img
                    src={src}
                    alt={"NETASH_OS " + name}
                    width="738"
                    height="1600"
                    loading="lazy"
                    draggable="false"
                  />
                </button>
              ))}
            </div>
            <button className="open-shot">⤢ &nbsp; Enlarge screenshot</button>
            <small>
              Map and reading previews use sample data. Screenshots include
              earlier Android builds.
            </small>
            <dialog aria-label="Screenshot viewer">
              <div className="viewer-bar">
                <button className="prev-shot" aria-label="Previous image">
                  ←
                </button>
                <span className="shot-title" aria-live="polite"></span>
                <button className="next-shot" aria-label="Next image">
                  →
                </button>
                <button className="zoom-shot" aria-pressed="false">
                  Zoom in
                </button>
                <button className="close" aria-label="Close screenshot">
                  ×
                </button>
              </div>
              <div className="shot-scroll" tabIndex="0">
                <img alt="" />
              </div>
            </dialog>
          </div>
          <div
            className="picker"
            role="group"
            aria-label="Explore app features"
          >
            {captures.map(([file, name, detail], i) => (
              <button key={file} aria-pressed={i === 0}>
                <span>{name}</span>
                <small>{detail}</small>
              </button>
            ))}
          </div>
          </>}
          <div className="download">
            {!official && <p className="version" aria-live="polite">{fieldBuild.version}</p>}
            {official && (
              <details>
                <summary>Will it work on my phone?</summary>
                <p>NETASH_OS requires Android 7.0 or later. The universal APK covers ARM64, 32-bit ARM and x86-64. Device settings and available storage can still affect installation.</p>
                {downloads.length > 1 && <p>When your browser reports a matching device, this page suggests a smaller APK. If the match is unclear, it offers Universal. You can also choose a file below.</p>}
                <p>Wi-Fi readings depend on your phone, router and permissions. A phone that supports 5 GHz will still use 2.4 GHz on a 2.4 GHz-only router.</p>
              </details>
            )}
            {official && (
              <details>
                <summary>Seeing “App not installed”?</summary>
                <p>Keep your installed copy and back up your field records. If you already have a newer version, keep it. Check free space and make sure the download finished.</p>
                <p>If the problem continues, send me the phone model, Android version and exact error. Leave out passwords and client details.</p>
                <div className="os-links">
                  <a href={"mailto:" + contact.email + "?subject=" + encodeURIComponent("NETASH_OS installation help · " + fieldBuild.version) + "&body=" + encodeURIComponent("Phone model: \nAndroid version: \nInstalled app version (if any): \nError message: ")}>Get installation help ↗</a>
                </div>
              </details>
            )}
            {official && downloads.length > 1 && (
              <details>
                <summary>Other Android downloads</summary>
                <p>Unsure which file to use? Choose Universal.</p>
                {downloads.map(file => (
                  <div key={file.abi} style={{marginBlock:14}}>
                    <a style={{textDecoration:"underline"}} href={file.url}>
                      {file.label} · {(file.bytes / 1e6).toFixed(1)} MB ↓
                    </a>
                    <code>SHA-256 {file.sha256}</code>
                  </div>
                ))}
              </details>
            )}
            <div className="os-links">
              <a href={betaRequest}>Request iPhone beta ↗</a>
              <a href="/field-guide.html">Field guide ↗</a>{official && <a href="/speed-test.html">Speed test guide ↗</a>}
              <a href="/netash-notices.html">Privacy &amp; terms</a>
            </div>
            {official && <details><summary>Speed test data and permissions</summary>
              <p>Tests can use hundreds of MB. Speedchecker requires background location and may run background tests. It shares measurements, IP, location and device information with its clients. On builds offering Nearby, M-Lab publishes your public IP and measurements for research. Review the provider prompt before agreeing. Other tools work without a speed test.</p>
            </details>}
            <details>
              <summary>Installation &amp; updates</summary>
              <p>Back up your records first. Compare the downloaded file’s SHA-256 checksum with the value below. If they differ, discard the file.</p>
              <code>{fieldBuild.sha256}</code>
              <p>Open the APK on Android. If you allow installs from your browser, turn that permission off afterward.</p>
              <p>For updates, tap the bell in NETASH_OS and choose Check now. Allow notifications for alerts.</p>
              <div className="os-links">
                <a href={safe(fieldBuild.notes)}>Release notes ↗</a>
                <a href={"mailto:" + contact.email + "?subject=NETASH_OS%20support"}>Get support</a>
                <a href="/netash-notices.html#delete">Delete account</a>
                <a href={safe(contact.github + "/NETASH-UTILITY")}>Web utility ↗</a>
              </div>
            </details>
          </div>
        </div>
        {official && <FieldNotes />}
        <details id="technician-hub" className="os-tour">
          <summary>Technician’s Hub · Try a sample site</summary>
          <HubPreview release={official ? fieldBuild : null} />
        </details>
      </section>
    );
  }
  function Services() {
    return (
      <section id="expertise" className="section wrap split">
        <div>
          <p className="eyebrow">03 / Expertise</p>
          <h2>
            Services<span>.</span>
          </h2>
          <p>{d.serviceIntro}</p>
          {official && <div className="os-links">
            <a href="/wifi-installation.html">Wi-Fi &amp; fibre installation</a>
            <a href="/cctv-installation.html">CCTV installation</a>
            <a href="/network-consultation.html">Network consultation</a>
          </div>}
        </div>
        <div className="services">
          {services.map(([name, copy], i) => (
            <details key={name} name="service">
              <summary>
                <span>0{i + 1}</span>
                {name}
              </summary>
              <p>{copy}</p>
              {visible("projects") && /web development/i.test(name) && (
                <a className="plain" href="#studio">
                  Try NETASH Studio <Arrow up />
                </a>
              )}
            </details>
          ))}
        </div>
      </section>
    );
  }
  function Field() {
    return (
      <section id="experience" className="section wrap">
        <p className="eyebrow">04 / Experience</p>
        <h2>
          In the field<span>.</span>
        </h2>
        <div className="work">
          {d.experience.map(([t, p], i) => (
            <article key={i}>
              <h3>{t}</h3>
              <p>{p}</p>
            </article>
          ))}
        </div>
      </section>
    );
  }
  function About() {
    return (
      <section id="about" className="section wrap split">
        <div>
          <p className="eyebrow">05 / About NETASH</p>
          <h2>
            {d.title}
            <span>.</span>
          </h2>
        </div>
        <div>
          <p data-edit="about">{d.about}</p>
          <p data-edit="more">{d.more}</p>
          <details hidden={d.hidden.length > 0} className="guide">
            <summary>
              <img
                src="/technician-avatar.png"
                width="52"
                height="52"
                alt=""
                loading="lazy"
              />
              Explore with NETASH
            </summary>
            <div>
              <a href="#projects">App &amp; downloads</a>
              <a href="#equipment">Hardware Lab</a>
              <a href="#expertise">Consultancy</a>
              <a href="#contact">Get in touch</a>
            </div>
          </details>
        </div>
      </section>
    );
  }
  function Contact() {
    const quote = /^https:\/\/wa\.me\/\d+\/?$/i.test(d.chat || "");
    const options = [
      ["Business website", "a website for my business"],
      ["Portfolio", "a personal portfolio"],
      ["Networking", "network installation or support"],
    ];
    return (
      <section id="contact" className="section wrap">
        <p className="eyebrow">06 / Contact</p>
        <h2>
          {d.hello}
          <span>.</span>
        </h2>
        <p>{d.invite}</p>
        {quote && official ? <Quote chat={d.chat} email={contact.email} /> : quote && (
          <div className="quote-links">
            <h3>What do you need a quote for?</h3>
            <div>
              {options.map(([name, service]) => (
                <a
                  key={name}
                  target="_blank"
                  rel="noopener noreferrer"
                  href={
                    d.chat +
                    "?text=" +
                    encodeURIComponent(
                      "Hi Edwin, I found you on NETASH. Could you quote me for " +
                        service +
                        "?",
                    )
                  }
                  aria-label={"Get a WhatsApp quote for " + service}
                >
                  {name} <Arrow up />
                </a>
              ))}
            </div>
            <p>
              Choose a service to open WhatsApp. You can edit the message before
              sending.
            </p>
          </div>
        )}
        <div className="actions">
          <a className={quote && official ? "plain" : "primary"} href={safe(d.chat)}>
            {quote && official ? "General enquiries on WhatsApp" : "WhatsApp"} <Arrow up />
          </a>
          <a className="plain" href={"mailto:" + contact.email}>
            {contact.email} <Arrow up />
          </a>
        </div>
      </section>
    );
  }

  useEffect(() => {
    if (!official) return;
    const controller = new AbortController();
    fetch("/api/android-updates?portfolio=1", {signal: controller.signal, credentials: "omit"})
      .then(response => response.ok ? response.json() : null)
      .then(feed => {
        const list = portfolioChoices(feed);
        if (controller.signal.aborted || list.length < 2) return;
        return androidAbi(navigator).then(device => {
          if (!controller.signal.aborted) {
            setAbi(device);
            setDownloads(list);
          }
        });
      })
      .catch(() => { /* Keep the last bundled release available. */ });
    return () => controller.abort();
  }, [official]);
  const ref = useRef(null);
  useLayoutEffect(() => {
    function revealHub() {
      const hub = ref.current?.querySelector("#technician-hub");
      if (hub && location.hash === "#technician-hub") hub.open = true;
    }
    revealHub();
    window.addEventListener("hashchange", revealHub);
    return () => window.removeEventListener("hashchange", revealHub);
  }, [data]);
  useLayoutEffect(() => enhance(ref.current, d.light), [data]);
  useEffect(() => {
    if (
      window === parent &&
      ["#field-notes", "#studio", "#speed-preview", "#netash-os", "#android-release", "#projects","#technician-hub"].includes(location.hash)
    )
      ref.current
        ?.querySelector(location.hash)
        ?.scrollIntoView({ block: "start", behavior: "instant" });
  }, []);
  return (
    <div
      ref={ref}
      className={"portfolio netash-profile dark layout-" + (d.layout || "Classic")}
      style={{
        "--custom": d.accent,
        "--curve": (d.radius ?? 16) + "px",
        "--gap": d.gap ? d.gap + "px" : undefined,
        "--base": d.background,
        fontFamily: d.font === "System" ? undefined : d.font,
      }}
    >
      <a className="skip" href="#home">
        Skip to content
      </a>
      {d.matrix && <MatrixBackground settings={d} />}
      {renderHeader()}
      <main>
        {official && <Festive />}
        <PageLinks d={d} base="/pages" />
        {renderHero()}
        {d.order.filter(visible).map((k) => (
          <div key={k} hidden={!visible(k)} style={{ display: "contents" }}>
            {
              {
                projects: renderProject(),
                equipment: (
                  <div className="wrap">
                    <EquipmentLab items={d.equipment} />
                  </div>
                ),
                expertise: <Services />,
                experience: <Field />,
                about: <About />,
              }[k]
            }
          </div>
        ))}
        {d.extra.map(([name, copy, link, img], i) => (
          <section key={i} className="section wrap split">
            <h2>{name}</h2>
            <div>
              {photo(img) && (
                <img style={{ width: "100%" }} src={photo(img)} alt="" />
              )}
              <p>{copy}</p>
              {safe(link) && (
                <a className="plain" href={safe(link)}>
                  View project ↗
                </a>
              )}
            </div>
          </section>
        ))}
        <Blocks d={d} />
        <Contact />
      </main>
      <footer className="wrap">
        <Logo />
        <small>
          © {new Date().getFullYear()} {d.first} {d.last}
        </small>
        <a href={safe(d.github)}>
          GitHub <Arrow up />
        </a>
        {d.social.map(([name, url], i) => (
          <a key={i} href={safe(url)}>
            {name} ↗
          </a>
        ))}
        <a href="#home">Back to top ↑</a>
        <nav className="legal-links" aria-label="Legal and support">
          <a href="/netash-notices.html#privacy">Privacy</a>
          <a href="/netash-notices.html#terms">Terms</a>
          <a href="/netash-notices.html#delete">Delete account</a>
          <a href="/netash-notices.html#support">Support &amp; complaints</a>
        </nav>
      </footer>
    </div>
  );
}

function enhance(root, light) {
  const get = (s) => root.querySelector(s);
  const all = (s) => [...root.querySelectorAll(s)];
  const events = new AbortController();
  function on(element, event, fn) {
    element.addEventListener(event, fn, { signal: events.signal });
  }
  const menu = get(".menu"),
    theme = get(".theme"),
    nav = get("#links");
  function toggle(open) {
    nav.classList.toggle("open", open);
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute(
      "aria-label",
      open ? "Close navigation" : "Open navigation",
    );
  }
  on(menu, "click", () => toggle(!nav.classList.contains("open")));
  on(document, "click", (e) => {
    if (!menu.contains(e.target)) toggle(false);
  });
  on(document, "keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("open")) {
      toggle(false);
      menu.focus();
    }
  });
  function setMode(dark) {
    root.classList.toggle("dark", dark);
    root.classList.toggle("light", !dark);
    theme.setAttribute(
      "aria-label",
      dark ? "Use light theme" : "Use dark theme",
    );
  }
  try {
    setMode(
      ((window === parent ? localStorage.getItem("netash-theme") : null) ??
        (light ? "light" : "dark")) !== "light",
    );
  } catch {
    setMode(!light);
  }
  on(theme, "click", () => {
    setMode(!root.classList.contains("dark"));
    try {
      if (window === parent)
        localStorage.setItem(
          "netash-theme",
          root.classList.contains("dark") ? "dark" : "light",
        );
    } catch {
      /* private browsing */
    }
  });
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Nairobi",
    hour: "2-digit",
    minute: "2-digit",
  });
  const tick = () => {
    get(".time").textContent = fmt.format(new Date()) + " EAT";
  };
  tick();
  const clock = setInterval(tick, 15000);
  if (get(".project .screens")) {
    const choices = all(".picker button"),
      images = all(".capture"),
      dialog = get(".screens dialog");
    const big = dialog.querySelector("img"),
      pane = get(".shot-scroll"),
      zoom = get(".zoom-shot");
    let current = 0;
    function magnify(large) {
      pane.classList.toggle("magnified", large);
      zoom.textContent = large ? "Fit screen" : "Zoom in";
      zoom.setAttribute("aria-pressed", String(large));
      pane.scrollTo(large ? (pane.scrollWidth - pane.clientWidth) / 2 : 0, 0);
    }
    function show(index) {
      current = (index + images.length) % images.length;
      choices.forEach((button, i) => {
        button.setAttribute("aria-pressed", String(i === current));
        images[i].hidden = i !== current;
      });
      const title = choices[current].querySelector("span").textContent;
      all(".shot-title").forEach((el) => {
        el.textContent =
          String(current + 1).padStart(2, "0") +
          " / " +
          String(images.length).padStart(2, "0") +
          " · " +
          title;
      });
      if (dialog.open) {
        const img = images[current].querySelector("img");
        big.src = img.src;
        big.alt = img.alt;
        magnify(false);
      }
    }
    function openShot() {
      dialog.showModal();
      show(current);
    }
    choices.forEach((el, i) =>
      on(el, "click", () => {
        show(i);
        if (window.matchMedia("(max-width:700px)").matches)
          get(".gallery-bar").scrollIntoView({ block: "start" });
      }),
    );
    images.forEach((el) => on(el, "click", openShot));
    on(get(".open-shot"), "click", openShot);
    all(".prev-shot").forEach((el) => on(el, "click", () => show(current - 1)));
    all(".next-shot").forEach((el) => on(el, "click", () => show(current + 1)));
    on(zoom, "click", () => magnify(!pane.classList.contains("magnified")));
    on(big, "click", () => zoom.click());
    on(dialog, "click", (e) => {
      if (
        e.target === pane ||
        e.target === dialog ||
        e.target.closest(".close")
      )
        dialog.close();
    });
    on(get(".project"), "keydown", (e) => {
      if (dialog.open && pane.classList.contains("magnified")) return;
      if (!e.target.closest(".screens,.picker")) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        show(current + (e.key === "ArrowRight" ? 1 : -1));
        if (e.target.closest(".picker")) choices[current].focus();
        else if (e.target.closest(".capture")) images[current].focus();
      }
    });
    for (const surface of [get(".handset"), pane]) {
      let start = null;
      on(surface, "touchstart", (e) => {
        start = e.touches.length === 1 ? e.touches[0] : null;
      });
      on(surface, "touchcancel", () => {
        start = null;
      });
      on(surface, "touchend", (e) => {
        if (!start || surface.classList.contains("magnified")) return;
        const end = e.changedTouches[0],
          dx = end.clientX - start.clientX,
          dy = end.clientY - start.clientY;
        start = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          if (e.cancelable) e.preventDefault();
          show(current + (dx < 0 ? 1 : -1));
        }
      });
    }
    show(
      Math.max(
        0,
        choices.findIndex(
          (button) => button.getAttribute("aria-pressed") === "true",
        ),
      ),
    );
  }
  const sections = all("main section[id]").filter(
    (x) => !x.closest("[hidden]"),
  );
  function track() {
    const active = sections
      .filter((s) => s.getBoundingClientRect().top < window.innerHeight * 0.34)
      .pop();
    for (const a of all("#links a")) {
      if (a.hash === "#" + active?.id)
        a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    }
  }
  on(window, "scroll", track);
  on(window, "resize", track);
  track();
  return () => {
    clearInterval(clock);
    events.abort();
  };
}

