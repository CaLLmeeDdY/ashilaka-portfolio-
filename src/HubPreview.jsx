import { useState } from "react";
import {FiWifi,FiHome,FiAward,FiCamera,FiMapPin,FiServer,FiMessageSquare} from "react-icons/fi";
import "./hub-preview.css";

const modes = [['Hotspot', FiWifi],['PPPoE / Home',FiHome],['Hub',FiAward]];
const screens = [
  ["overview","Inside the Hub","Open Field Sites, Utility, Cheatcode 101 and Packet Merger from one screen. Listed technicians can chat and share their best scores."],
  ["drawer","Find the Hub","Open the dashboard drawer and choose Technician’s Hub below Network Tools. Pin it with the star for quicker access."],
  ["login","Sign in","Use your technician account or unlock a saved session. Offline device records remain separate."],
  ["hotspot","Hotspot installation","Record the site owner, landlord or landlady, contact details and the number of chained routers."],
  ["home","PPPoE / Home","Keep the customer account, service status and installation notes together. Leave passwords out of site records."],
  ["guide","Cheatcode 101","Look up fibre colours, Ethernet terminations and common ports while you work."]
];
function HubTour({release}) {
  const [step,select]=useState(0);
  const [file,title,caption]=screens[step];
  return <div className="hub-tour">
    <div className="tour-copy">
      <small>NETASH_OS　/　ANDROID 4.1.0 {release ? "" : "PREVIEW"}</small>
      <h3 id="tech-title">Technician’s Hub</h3>
      <p>From installation notes to team chat, here’s what I use on a field visit. Choose a screen to explore the app.</p>
      <div className="tour-tabs" role="group" aria-label="Android screenshots">
        {screens.map(([key,name],i)=><button type="button" key={key} aria-pressed={step===i} onClick={()=>select(i)}><span>0{i+1}</span> {name}</button>)}
      </div>
      <div aria-live="polite"><p>{caption}</p></div>
      {release ? <a className="primary" href={release.url}>Download v4.1.0 APK ↓</a> : <a href="#netash-os">See the current Android release ↑</a>}
    </div>
    <figure>
      <a href={'/hub/'+file+'.webp'} target="_blank" rel="noreferrer" aria-label={'Enlarge '+title+' in a new tab'}><img loading="lazy" src={'/hub/'+file+'.webp'} alt={title+' in NETASH_OS'} /></a>
      <figcaption><button type="button" aria-label="Previous Hub screen" onClick={()=>select((step+5)%6)}>←</button>0{step+1} / 06<button type="button" aria-label="Next Hub screen" onClick={()=>select((step+1)%6)}>→</button></figcaption>
    </figure>
  </div>
}

export default function HubPreview({release}) {
  const [view,choose]=useState(0);
  const [count,change]=useState(4);
  const home=view===1;
  return <section id="technician-hub" className="tech-preview" aria-labelledby="tech-title">
    <HubTour release={release} />
    <div className="tech-intro">
      <span>FIELD SITES　/　TRY IT</span>
      <h3>Explore a sample site</h3>
      <p>Adjust the router count at Jacaranda Court or switch to a home connection to see how the record changes.</p>
      <p>Use Hub to preview the leaderboard. Real site photos stay on your phone.</p>
    </div>
    <div className="tech-panel">
      <div className="tech-tabs">{modes.map(([name,Icon],i)=><button key={name} type="button" aria-pressed={i===view} onClick={()=>choose(i)}><Icon aria-hidden="true"/>{name}</button>)}</div>
      <div className="tech-body" aria-live="polite">
      <small>INTERACTIVE DEMO　/　SAMPLE DATA</small>
      {view===2?<><h4>Packet Merger</h4>
        <p>Players can share a personal best and open technician chat during a game.</p>
        {['Amani','Zuri','Baraka'].map((n,i)=><div className="tech-rank" key={n}><span>0{i+1}</span>{n}<b>{[8192,4096,2048][i]} bytes</b></div>)}
        <p><FiMessageSquare/> Amani　·　Anyone up for another round?</p>
      </>:<>
        <h4><FiMapPin/>{home?'Acacia House · 2B':'Jacaranda Court'}</h4>
        <dl>{(home?[['Customer','Sam K.'],['Account','DEMO-104'],['PPPoE username','sample@demo'],['Package','30 Mbps']]:[['Site owner','Ivy M.'],['Landlord','Alex K.'],['ONU','DEMO-028'],['Signal','−19.4 dBm']]).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        {!home&&<><label>Chained routers <b>{count}</b><input aria-label="Chained routers" type="range" min="1" max="6" value={count} onChange={e=>change(Number(e.target.value))}/></label>
          <div className="tech-chain" aria-hidden="true"><FiServer/>{Array.from({length:count},(_,i)=><span key={i}><FiWifi/></span>)}</div></>}
        <p><FiCamera/> Photo slots　·　Overview / ONU / Device</p>
      </>}
      </div>
    </div>
  </section>
}
