import { useState } from "react";
import {FiWifi,FiHome,FiAward,FiCamera,FiMapPin,FiServer,FiMessageSquare} from "react-icons/fi";
import "./hub-preview.css";

const modes = [['Hotspot', FiWifi],['PPPoE / Home',FiHome],['Hub',FiAward]];
export default function HubPreview() {
  const [view,choose]=useState(0);
  const [count,change]=useState(4);
  const home=view===1;
  return <section id="technician-hub" className="tech-preview" aria-labelledby="tech-title">
    <div className="tech-intro">
      <span>NETASH_OS　/　4.1.0 PREVIEW</span>
      <h3 id="tech-title">Technician Hub</h3>
      <p>On a return visit, I want to know who has access, where the fibre terminates and which router serves each floor. Field Sites brings those details together.</p>
      <p>Try a sample installation or explore the community features. The Android update is in testing.</p>
      <a href="#netash-os">Current Android release ↑</a>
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
