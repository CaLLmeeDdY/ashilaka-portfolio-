import OwnerHome from './OwnerHome'
import LauncherIcon from './LauncherIcon'
import AppReports from "./AppReports";
import NetashMark from './NetashMark'
import './netash-theme.css'
import ProjectDesk from "./ProjectDesk";
import {Identity,Avatar} from "./Identity"
import BusinessDesk from "./BusinessDesk"
import {FiExternalLink,FiGrid,FiGlobe,FiInbox,FiBriefcase,FiLogOut,FiMenu,FiX,FiList,FiEdit3,FiLayers,FiCopy,FiLock} from "react-icons/fi";
import React, { useState, useEffect, useRef } from "react";
import { api } from "./store";
import "./dashboard.css";
import "./project-desk.css";

export function Pattern({ seed = 0 }) {
  return (
    <svg
      aria-hidden="true"
      className="contour"
      viewBox="0 0 680 240"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      stroke="currentColor"
    >
      {Array.from({ length: 35 }, (_, i) => (
        <path
          key={i}
          opacity={0.22 + i * 0.019}
          d={
            "M-35 " +
            (208 + i * 3) +
            " C170 " +
            (340 - i * 6) +
            " 170 " +
            (-160 + seed * 13 + i * 9) +
            " 366 " +
            (93 + i * 3) +
            " S575 " +
            (310 - i * 12) +
            " 748 " +
            (5 + i * 7)
          }
        />
      ))}
    </svg>
  );
}
export function useLook(scope) {
  const key = "netash-desk-" + scope;
  const fallback = "Nebula";
  const read = () => {
    try {
      const v = localStorage.getItem(key);
      const preferred = localStorage.getItem('ns-entry')
      if (preferred && (!v || v==='Daylight' || v==='Nebula')) return preferred==='light'?'Daylight':'Nebula'
      return ["Plum" , "Daylight", "Ocean", "Nebula"].includes(v) ? v : fallback;
    } catch {
      return fallback;
    }
  };
  const [look, choose] = useState(read);
  useEffect(() => choose(read()), [key]);
  return [
    look,
    <select
      className="look"
      aria-label="Dashboard theme"
      title="Dashboard theme"
      value={look}
      onChange={(e) => {
        choose(e.target.value);
        try {
          localStorage.setItem(key, e.target.value);
          localStorage.setItem('ns-entry', e.target.value==='Daylight'?'light':'dark');
        } catch {}
      }}
    >
      <option value="Nebula">Cyan</option>
      <option>Ocean</option>
      <option>Plum</option>
      <option>Daylight</option>
    </select>,
  ];
}
const Finance=React.lazy(()=>import("./Finance"))
export default function Dashboard({
  manager, founder,
  sites,
  reviews,
  pending,
  enter,
  openReview,
  refresh,
  token,
  lookControl,
  busy,
  msg,
  exit,
  email, greeting,
  unsaved,
}) {
  const [ready,loaded]=useState(false),
    [filter, pick] = useState("All"),
    [names, set] = useState([]),
    [published, live] = useState([]),
    [issue, warn] = useState("");
  const [panel,open]=useState(founder && manager ? "overview":"projects"),[identity,record]=useState(),[failure,fail]=useState(false)
  const drawer = useRef(null);

  const profile=identity?.body||{}
  function loadProfile(){
    fail(false)
    api("profiles?select=body,rev",token).then(rows=>record(rows[0]||null)).catch(()=>fail(true))
  }
  useEffect(loadProfile,[token])
  const assigned = new Set(sites);
  const reviewOnly = [...new Map(reviews.filter(x=>!assigned.has(x.slug)).map(x=>[x.slug,x])).values()];
  const all = [
    ...new Set([
      ...(manager ? ["netash"] : []),
      ...sites,
      ...reviewOnly.map((x) => x.slug),
    ]),
  ];
  const draftsBySlug = new Map(names.map(x=>[x.slug,x]));
  const submittedBySlug = new Map(pending.map(x=>[x.slug,x]));
  const reviewBySlug = new Map(reviewOnly.map(x=>[x.slug,x]));
  const publicSlugs = new Set(published);
  const queue = manager ? all.filter(slug=>submittedBySlug.has(slug)) : [];
  const scope = JSON.stringify(all.filter(x=>/^[a-z0-9-]+$/.test(x)));
  const reviewState = (slug) => {
    const submitted = submittedBySlug.get(slug);
    if (!submitted) return "";
    const draft = draftsBySlug.get(slug);
    if (!draft || draft.rev == null || submitted.rev == null) return "Check revision";
    return unsaved===slug || draft.rev!==submitted.rev ? "Resubmission needed" : "Ready for review";
  };
  const title = (slug) => {
    const info = draftsBySlug.get(slug);
    return slug === "netash"
      ? "Edwin Ashilaka Ouma"
      : info?.project ||
          reviewBySlug.get(slug)?.project ||
          info?.title ||
          slug;
  };
  const projects=all.map(slug=>({
    slug,name:title(slug),review:reviewBySlug.get(slug),live:publicSlugs.has(slug),
    revision:draftsBySlug.get(slug)?.rev,uncommitted:unsaved===slug,
    status:manager?reviewState(slug):"", editable:assigned.has(slug)||(manager&&slug==="netash")
  }));
  useEffect(() => {
    let active = true;
    const items = JSON.parse(scope);
    loaded(false);warn("");set([]);live([]);
    async function read() {
      try {
        const [metadata,links] = await Promise.all([api(
          "drafts?select=slug,rev,project:body->>projectName,title:body->>first",
          token,
        ), (async()=>{
          const links=[];
          for (let i = 0; active && i < items.length; i += 60)
            links.push(
            ...(await api(
              "live?select=slug&slug=in.(" +
                items.slice(i, i + 60).join(",") +
                ")",
            )),
          );
          return links;
        })()]);
        if (active) {
          set(metadata);
          live(links.map((x) => x.slug));
          loaded(true);
          warn("");
        }
      } catch {
        if (active)
          warn("Some site details are unavailable. Refresh to try again.");
      }
    }
    read();
    return () => {
      active = false;
    };
  }, [sites, token, scope]);
  const views = [
    ["All", manager ? "All projects" : "My websites", FiGrid, all.length],
    ["Live", "Published", FiGlobe, ready?projects.filter(p=>p.live).length:"—"],
    ...(manager ? [["For review", "Awaiting review", FiInbox, queue.length],["Private","Private drafts",FiLock,ready?projects.filter(p=>!p.live).length:"—"]]
      : [["Editable", "Editable", FiEdit3, sites.length], ["Review only", "Review only", FiInbox, reviewOnly.length]])
  ];
  function navigate(destination, view = "All") {
    drawer.current?.close();
    if (destination === "projects") {
      pick(view);

    }
    open(destination);
    window.scrollTo({top:0,behavior:"instant"});
  }
  useEffect(() => { window.scrollTo({top:0,behavior:"instant"}); }, [panel]);
  const brand = <strong className="desk-brand">
    <NetashMark/>
    NETASH <span>STUDIO</span>
  </strong>;
  const menu = <nav aria-label="Workspace navigation" className="desk-nav">
    <div>{brand}<button className="desk-close" aria-label="Close menu" onClick={()=>drawer.current.close()}><FiX/></button></div>
    <small>{manager ? "Admin workspace" : "Client workspace"}</small>
    {founder && manager && <button aria-current={panel==="overview"?"page":undefined} onClick={()=>navigate("overview")}><FiLayers/>Owner dashboard</button>}
    {views.map(([id,label,Icon,n])=>
      <button key={id} onClick={()=>navigate("projects",id)} aria-current={panel==="projects" && filter===id ? "page" : undefined}>
        <Icon aria-hidden="true"/>{label}<b>{n}</b>
      </button>)}
    {manager && <>
      <small>Manage</small>
      {founder && <button aria-current={panel==="finance"?"page":undefined} onClick={()=>navigate("finance")}><FiBriefcase/>Financial</button>}
      {founder && <button aria-current={panel==="admins"?"page":undefined} onClick={()=>navigate("admins")}><FiList/>Administrators</button>}
      {founder && <button aria-current={panel==="app-reports"?"page":undefined} onClick={()=>navigate("app-reports")}><LauncherIcon/>NETASH_OS</button>}
      {founder && (
        <a
          href="https://loracyang.netash.co.ke/admin"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="LORACYANG Admin (opens in a new tab)"
          style={{display:"flex",alignItems:"center",gap:12,padding:"10px 13px",minHeight:44,borderRadius:11,color:"var(--te)",background:"var(--wash)",font:"530 14px system-ui",textDecoration:"none"}}
        >
          <FiExternalLink aria-hidden="true" size={17}/> LORACYANG Admin
        </a>
      )}
      <button aria-current={panel==="business"?"page":undefined} onClick={()=>navigate("business")}><FiBriefcase/>Business</button>
      <button disabled={busy} onClick={()=>{drawer.current?.close(); enter("netash","templates")}}><FiLayers/>Templates</button>
      <button disabled={busy} onClick={()=>{drawer.current?.close(); enter("netash","clone")}}><FiCopy/>Clone Mode</button>
    </>}
    <div className="desk-account">
      <small>Account</small>
      <button aria-current={panel==="profile"?"page":undefined} disabled={identity===undefined&&!failure}
        onClick={()=>failure?loadProfile():navigate("profile")}>
        <Avatar profile={profile}/><span>{failure?"Retry profile":"My profile"}</span>
      </button>
      <label>Theme {lookControl}</label>
      <button disabled={busy} onClick={exit}><FiLogOut/>Sign out</button>
    </div>
  </nav>;
  return (
    <div className="space desk-space" data-workspace={manager?"admin":"client"}>
      <div className="desk-fixed">{menu}</div>
      <div className="desk-page">
        <header className="desk-mobile">
          <button aria-label="Open menu" aria-haspopup="dialog" onClick={()=>drawer.current.showModal()}><FiMenu/></button>
          {brand}
          <button aria-label={failure?"Retry profile":"My profile"} disabled={identity===undefined&&!failure}
            onClick={()=>failure?loadProfile():navigate("profile")}><Avatar profile={profile}/></button>
        </header>
        <dialog ref={drawer} className="desk-drawer" aria-label="Workspace" onClick={e=>{if(e.target===drawer.current) drawer.current.close()}}>{menu}</dialog>
      {manager && founder && panel==="finance"?<React.Suspense fallback={<p>Loading Financial…</p>}><Finance key={token} token={token}/></React.Suspense>:manager && founder && panel==="overview"?<OwnerHome {...{token,enter,navigate,busy,msg,unsaved}}/>:founder && panel==="app-reports"?<AppReports token={token} close={()=>navigate("projects")}/>:founder && panel==="admins"?<Administrators token={token} close={()=>navigate("projects")}/>:panel==="profile"?<div className="board"><Identity profile={profile} token={token} email={email} row={identity} saved={record} close={()=>open("projects")}/></div>:manager&&panel==="business"?<BusinessDesk token={token} sites={all} close={()=>open("projects")}/>:<ProjectDesk
        {...{manager,founder,profile,email,greeting,projects,views,filter,pick,ready,issue,busy,msg,enter,openReview,refresh}}
        pendingCount={queue.length} />}
      </div>
    </div>
  );
}

function Administrators({token,close}) {
  const [rows,setRows]=useState([]);
  const [email,setEmail]=useState("");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  async function run(action_name,target=""){
    setBusy(true);
    setMessage("");
    try {
      const data=await api("/rest/v1/rpc/studio_admins", token,{action_name,target});
      setRows(data);
      setEmail("");
      setMessage(action_name==="list" ? data.length ? "" : "You are the only administrator." :
        action_name==="grant" ? "Administrator access granted." : "Administrator access removed. Client assignments remain.");
    } catch {
      setMessage(action_name==="grant" ? "Could not grant access. Check that this client signed in and verified their email." : "Could not verify access. Refresh and try again.");
    } finally { setBusy(false); }
  }
  useEffect(()=>{run("list")},[token]);
  return <section className="board" style={{maxWidth:760,overflowWrap:"anywhere"}}>
    <button onClick={close}>← Projects</button>
    <h1>Administrators</h1>
    <p>Only you can change this list. Administrators can edit all drafts and view business data. They cannot approve or publish sites.</p>
    <p>First invite the person from a client project under Clients. Once they sign in, enter their verified email here.</p>
    <form style={{display:"grid",gap:12,marginBlock:24}} onSubmit={e=>{
      e.preventDefault();
      if(!busy && window.confirm("Give "+email.trim()+" administrator access to all Studio projects and business data?")) run("grant",email.trim());
    }}>
      <label htmlFor="admin-address">Verified client email</label>
      <input style={{minWidth:0,padding:14,borderRadius:10,border:"1px solid currentColor",background:"transparent",color:"inherit"}} required id="admin-address" type="email" value={email} disabled={busy} onChange={e=>setEmail(e.target.value)}/>
      <button disabled={busy}>Grant administrator access</button>
    </form>
    <p role="status">{busy?"Checking access…":message}</p>
    {rows.map(row=><p key={row.id}>{row.email} <button disabled={busy} onClick={()=>window.confirm("Remove administrator access for "+row.email+"?")&&run("remove",row.id)}>Remove access</button></p>)}
  </section>
}
