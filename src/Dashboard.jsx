import LauncherIcon from './LauncherIcon'
import AppReports from "./AppReports";
import NetashMark from './NetashMark'
import './netash-theme.css'
import LiveAddress from "./LiveAddress";
import {Identity,Sky,Avatar} from "./Identity"
import BusinessDesk from "./BusinessDesk"
import {FiGrid,FiGlobe,FiInbox,FiBriefcase,FiLogOut,FiMenu,FiX,FiList,FiEdit3,FiRefreshCw,FiPlus,FiLayers,FiCopy,FiSearch} from "react-icons/fi";
import React, { useState, useEffect, useRef } from "react";
import { api } from "./store";
import "./dashboard.css";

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
      <option>Nebula</option>
      <option>Ocean</option>
      <option>Plum</option>
      <option>Daylight</option>
    </select>,
  ];
}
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
  email,
  unsaved,
}) {
  const [search, find] = useState(""),
    [filter, pick] = useState("All"),
    [names, set] = useState([]),
    [published, live] = useState([]),
    [issue, warn] = useState("");
  const [panel,open]=useState("projects"),[identity,record]=useState(),[failure,fail]=useState(false)
  const drawer = useRef(null);
  const [compact, arrange] = useState(false);
  const profile=identity?.body||{}
  function loadProfile(){
    fail(false)
    api("profiles?select=body,rev",token).then(rows=>record(rows[0]||null)).catch(()=>fail(true))
  }
  useEffect(loadProfile,[token])
  const reviewOnly = reviews.filter((x) => !sites.includes(x.slug));
  const all = [
    ...new Set([
      ...(manager ? ["netash"] : []),
      ...sites,
      ...reviewOnly.map((x) => x.slug),
    ]),
  ];
  const queue = pending.map((x) => x.slug);
  const reviewState = (slug) => {
    const submitted = pending.find(x=>x.slug===slug);
    if (!submitted) return "";
    const draft = names.find(x=>x.slug===slug);
    if (!draft) return "Check revision";
    return unsaved===slug || draft.rev!==submitted.rev ? "Resubmission needed" : "Ready for review";
  };
  const title = (slug) => {
    const info = names.find((x) => x.slug === slug);
    return slug === "netash"
      ? "Edwin Ashilaka Ouma"
      : info?.project ||
          reviews.find((x) => x.slug === slug)?.project ||
          info?.title ||
          slug;
  };
  const shown = all.filter(
    (x) =>
      (filter === "All" ||
        (filter === "For review"
          ? queue.includes(x)
          : filter === "Live"
            ? published.includes(x)
            : filter === "Editable" ? sites.includes(x) : reviewOnly.some((s) => s.slug === x))) &&
      (title(x) + " " + x).toLowerCase().includes(search.toLowerCase().trim()),
  );
  useEffect(() => {
    let active = true;
    const items = all.filter((x) => /^[a-z0-9-]+$/.test(x));
    async function read() {
      try {
        const metadata = await api(
          "drafts?select=slug,rev,project:body->>projectName,title:body->>first",
          token,
        );
        if (active) set(metadata);
        let links = [];
        for (let i = 0; i < items.length; i += 60)
          links.push(
            ...(await api(
              "live?select=slug&slug=in.(" +
                items.slice(i, i + 60).join(",") +
                ")",
            )),
          );
        if (active) {
          live(links.map((x) => x.slug));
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
  }, [sites, token]);
  const views = [
    ["All", manager ? "All projects" : "My websites", FiGrid, all.length],
    ["Live", "Published", FiGlobe, published.length],
    ...(manager ? [["For review", "Awaiting review", FiInbox, queue.length]]
      : [["Editable", "Editable", FiEdit3, sites.length], ["Review only", "Review only", FiInbox, reviewOnly.length]])
  ];
  function navigate(destination, view = "All") {
    drawer.current?.close();
    if (destination === "projects") {
      pick(view);
      find("");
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
    {views.map(([id,label,Icon,n])=>
      <button key={id} onClick={()=>navigate("projects",id)} aria-current={panel==="projects" && filter===id ? "page" : undefined}>
        <Icon aria-hidden="true"/>{label}<b>{n}</b>
      </button>)}
    {manager && <>
      <small>Manage</small>
      {founder && <button aria-current={panel==="admins"?"page":undefined} onClick={()=>navigate("admins")}><FiList/>Administrators</button>}
      {founder && <button aria-current={panel==="app-reports"?"page":undefined} onClick={()=>navigate("app-reports")}><LauncherIcon/>NETASH_OS</button>}
      <button aria-current={panel==="business"?"page":undefined} onClick={()=>navigate("business")}><FiBriefcase/>Business</button>
      <button disabled={busy} onClick={()=>{drawer.current.close(); enter("netash","templates")}}><FiLayers/>Templates</button>
      <button disabled={busy} onClick={()=>{drawer.current.close(); enter("netash","clone")}}><FiCopy/>Clone Mode</button>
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
    <div className="space desk-space">
      <div className="desk-fixed">{menu}</div>
      <div className="desk-page">
        <header className="desk-mobile">
          <button aria-label="Open menu" aria-haspopup="dialog" onClick={()=>drawer.current.showModal()}><FiMenu/></button>
          {brand}
          <button aria-label={failure?"Retry profile":"My profile"} disabled={identity===undefined&&!failure}
            onClick={()=>failure?loadProfile():navigate("profile")}><Avatar profile={profile}/></button>
        </header>
        <dialog ref={drawer} className="desk-drawer" aria-label="Workspace" onClick={e=>{if(e.target===drawer.current) drawer.current.close()}}>{menu}</dialog>
      {founder && panel==="app-reports"?<AppReports token={token} close={()=>navigate("projects")}/>:founder && panel==="admins"?<Administrators token={token} close={()=>navigate("projects")}/>:panel==="profile"?<div className="board"><Identity profile={profile} token={token} email={email} row={identity} saved={record} close={()=>open("projects")}/></div>:manager&&panel==="business"?<BusinessDesk token={token} sites={all} close={()=>open("projects")}/>:<div className="board">
        <section className="welcome">
          <div className="welcome-sky"><Sky scene={profile.scene||"Orbit"} plum={!manager}/></div>
          <div>
            <small>
              {profile.name || (founder?"EDWIN ASHILAKA":email)} · {founder?"SUPER ADMIN":manager?"ADMIN":"WORKSPACE"}
            </small>
            <h1>Welcome back{profile.name ? ", " + profile.name : founder ? ", Edwin" : ""}!</h1>
            <strong>{manager ? "Studio overview" : "My websites"}</strong>
            <p>
              {manager
                ? "Create websites and check the progress of each draft."
                : "Open a project to edit your draft or review the version Edwin shared."}
            </p>
            {manager ? (
              <div className="quick">
                <button
                  className="go"
                  onClick={() => enter("netash", "new")}
                  disabled={busy}
                >
                  <FiPlus/> New project
                </button>
                <button
                  onClick={() => enter("netash", "templates")}
                  disabled={busy}
                >
                  <FiLayers/> Templates
                </button>
                <button
                  onClick={() => enter("netash", "clone")}
                  disabled={busy}
                >
                  <FiCopy/> Clone Mode
                </button>
              </div>
            ) : (
              <small>{email || "Invitation access"}</small>
            )}
          </div>
        </section>
        {manager && <section className="owner-status" aria-label="Publication permissions">
          <div>
            <strong>{founder ? "You approve publication" : "Editing access only"}</strong>
            <p>{founder ? "Review the public copy before approving. A client who edits a submission must send it again."
              : "You can edit drafts. Only the designated owner can approve and publish a website."}</p>
          </div>
          {founder && !!queue.length && <button disabled={busy} onClick={()=>navigate("projects","For review")}>
            <FiInbox/> Review queue ({queue.length})
          </button>}
        </section>}
        <div className="desk-stats">
          {views.map(([id,label,Icon,n])=>
            <button key={id} aria-pressed={filter===id} onClick={()=>{
              pick(id); find("");
              document.getElementById("desk-projects")?.focus({preventScroll:true});
              document.getElementById("desk-projects")?.scrollIntoView({block:"nearest"});
            }}>
              <Icon/><strong>{n}</strong><span>{label}</span>
            </button>)}
        </div>
        {unsaved && (
          <p>
            <button disabled={busy} onClick={() => enter(unsaved, "edit")}>
              Resume {unsaved} ↗
            </button>{" "}
            This draft has unsaved edits.
          </p>
        )}
        <div className="projects-head desk-tools">
          <h2 id="desk-projects" tabIndex={-1}>{views.find(([id])=>id===filter)?.[1]}</h2>
          <div className="desk-find"><FiSearch/><input aria-label="Find project" type="search" placeholder="Search projects"
            value={search} onChange={e=>find(e.target.value)}/></div>
          <button disabled={busy} onClick={refresh} aria-label="Refresh projects" title="Refresh projects"><FiRefreshCw/></button>
          <button aria-label="Grid view" title="Grid view" aria-pressed={!compact} onClick={()=>arrange(false)}><FiGrid/></button>
          <button aria-label="List view" title="List view" aria-pressed={compact} onClick={()=>arrange(true)}><FiList/></button>
        </div>
        <div className="board-status" role="status">
          {busy ? "Opening…" : issue || msg}
        </div>
        <div className={compact ? "projectgrid desk-list" : "projectgrid"}>
          {shown.map((s) => {
            const i = all.indexOf(s);
            const readOnly = reviewOnly.find((x) => x.slug === s);
            const liveNow = published.includes(s);
            const label = title(s);
            return (
              <article key={s}>
                <div className={"cover tone" + (i % 5)}>
                  <Pattern seed={i % 7} />
                  <strong>{String(label).slice(0, 2).toUpperCase()}</strong>
                  <small>
                    {queue.includes(s)
                      ? reviewState(s)
                      : liveNow
                        ? "● Live"
                        : "Private"}
                  </small>
                </div>
                <div className="info">
                  <small>
                    {manager
                      ? s === "netash"
                        ? "MAIN PORTFOLIO"
                        : "CLIENT PROJECT"
                      : readOnly
                        ? "REVIEW ONLY"
                        : "DRAFT EDITOR"}
                  </small>
                  <h3>{label}</h3>
                  <p><LiveAddress slug={s} live={liveNow} /></p>
                  <div className="quick">
                    {readOnly ? (
                      <button
                        className="go"
                        onClick={() => openReview(readOnly)}
                      >
                        Review site
                      </button>
                    ) : (
                      <>
                        <button
                          className="go"
                          disabled={busy}
                          onClick={() => enter(s, founder && queue.includes(s) ? "review" : "edit")}
                        >
                          {founder && queue.includes(s) ? "Open submission" : "Edit site"} ↗
                        </button>
                        {founder && s !== "netash" && (
                          <button
                            disabled={busy}
                            onClick={() => enter(s, "Clients")}
                          >
                            Clients
                          </button>
                        )}
                        {!manager && s !== "netash" && <button disabled={busy} onClick={()=>enter(s,"templates")}><FiLayers/> Templates</button>}
                        {!manager && (
                          <button
                            disabled={busy}
                            onClick={() => enter(s, "clone")}
                          >
                            <FiCopy/> Clone Mode
                          </button>
                        )}
                        <button
                          disabled={busy}
                          onClick={() => enter(s, "Hosting")}
                        >
                          Hosting
                        </button>
                      </>
                    )}
                    {liveNow && (
                      <LiveAddress slug={s} live={liveNow}>
                        View live ↗
                      </LiveAddress>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        {!shown.length && <p>No matching projects. <button onClick={()=>navigate("projects")}>Show all</button></p>}
        {!manager && (
          <p>
            Only Edwin can publish. Use Submit for review when your draft is
            ready.
          </p>
        )}
      </div>}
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
