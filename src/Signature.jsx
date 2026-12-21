import {useState} from "react";
import MatrixBackground from "./MatrixBackground";
import {Blocks,PageLinks} from "./Blocks";
import {safe,photo} from "./store";
import Scene from "./Scene";

export default function Signature({d,base}) {
  const [mode,toggle]=useState(null);
  const [paused,pause]=useState(false);
  const light=mode??d.light;
  const active=d.motion!==false&&!paused;
  const sections=(d.blocks||[]).filter(b=>!b.hidden&&!b.page&&b.items.length);
  const first=sections[0];
  const tone=light?"#006c76":d.accent;
  const ink=light?"#f5f8f8":d.background;
  return <div className={"portfolio signature "+(light?"light":"dark")+" layout-"+d.layout}
    style={{"--custom":tone,"--base":ink,"--bg":ink,"--accent":tone,"--ink":ink,"--tone":tone,
      "--curve":(d.radius??16)+"px","--gap":(d.gap??60)+"px",fontFamily:d.font==="System"?undefined:d.font}}>
    {d.demo&&<div className="demo-note">Demo · Sample content · Enquiries and payments disabled</div>}
    <header><div className="wrap top">
      <a className="logo" href="#home"><span className="signal"/>{d.first}</a>
      <nav>{sections.slice(0,2).map(b=><a key={b.id} href={"#block-"+b.id}>{b.title}</a>)}</nav>
      <div className="utilities">
        {d.motion!==false&&<button type="button" className="theme" onClick={()=>pause(!paused)} aria-label={paused?"Resume motion":"Pause motion"}>{paused?"▷":"Ⅱ"}</button>}
        <button type="button" className="theme" aria-label={light?"Use dark theme":"Use light theme"} onClick={()=>toggle(!light)}>{light?"☾":"☼"}</button>
        <a className="connect" href="#contact">Contact ↗</a>
      </div>
    </div></header>
    <PageLinks d={d} base={base}/>
    <div className={"signature-stage"+(active?" running":"")}>
      {active&&d.matrix&&!light&&<MatrixBackground settings={{rain:d.rain||tone,density:Math.max(10,Number(d.density)||19),speed:d.speed||1}}/>}
      <section id="home" className="hero wrap">
        <div className="headline">
          <p className="eyebrow"><span className="signal"/><span data-edit="location">{d.location}</span></p>
          <h1><span data-edit="first">{d.first}</span>{d.last&&<> <br/>{d.last}</>}<span>.</span></h1>
          <p className="role" data-edit="role">{d.role}</p>
          <p className="intro" data-edit="intro">{d.intro}</p>
          <div className="actions">
            {first&&<a className="primary" href={"#block-"+first.id}>Explore my work →</a>}
            <a className="plain" href="#contact">{d.hello} ↗</a>
          </div>
        </div>
        <div className={"scenic signature-orbit"+(active?" play":"")}>
          <svg className="orbit" viewBox="0 0 500 500" aria-hidden="true">
            <circle cx="250" cy="250" r="241" strokeDasharray="1 8" strokeWidth="6"/>
            <circle cx="250" cy="250" r="226" strokeWidth=".6"/>
            <path d="M9 250h22m438 0h22M250 9v22m0 438v22"/>
            <circle cx="410" cy="90" r="5" fill="currentColor"/>
          </svg>
          <Scene key={d.artwork} d={d} frozen={paused}/>
        </div>
      </section>
    </div>
    {d.about&&<section id="about" className="section wrap"><p className="eyebrow">About</p><p data-edit="about">{d.about}</p></section>}
    {[...d.services,...d.extra].map(([name,copy,url,img],i)=><section className="section wrap" key={i}>
      <h2>{name}</h2><p>{copy}</p>{photo(img)&&<img src={photo(img)} alt=""/>}{safe(url)&&<a href={safe(url)}>Learn more ↗</a>}
    </section>)}
    <Blocks d={d}/>
    <section className="section wrap" id="contact">
      <h2 data-edit="hello">{d.hello}</h2>
      <div className="actions">
        {d.email&&<a href={"mailto:"+d.email}>{d.email}</a>}
        {safe(d.chat)&&<a className="primary" href={safe(d.chat)}>WhatsApp ↗</a>}
        {d.social.map(([name,url],i)=>safe(url)&&<a key={i} href={safe(url)}>{name}</a>)}
        <a href="#home">Back to top ↑</a>
      </div>
    </section>
  </div>
}
