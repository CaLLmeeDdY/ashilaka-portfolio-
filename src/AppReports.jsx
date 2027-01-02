import StudioLoading from './StudioLoading'
import {useEffect,useMemo,useState} from "react"
import "./app-reports.css"
import PilotLayout from "./PilotLayout.jsx"
import AppLayout from "./AppLayout.jsx"

export default function AppReports({token,close}){
 const [pilot,openPilot]=useState(false)
 const [configure,show]=useState(false)
 const [tick,reload]=useState(0),[data,set]=useState(null)
 const [search,query]=useState(""),[filter,choose]=useState("All")
 useEffect(()=>{
   const c=new AbortController()
   set(null)
   const read=async options=>{
     const url="/api/android-updates"+(options.method?"":"?counts=1")
     const r=await fetch(url,{...options,signal:c.signal,redirect:"error",cache:"no-store"})
     if(!r.ok)throw Error()
     return r.json()
   }
   Promise.all([read({}).catch(()=>null),read({method:"POST",headers:{Authorization:"Bearer "+token}}).catch(()=>null)]).then(([feed,report])=>{
     if(!c.signal.aborted)set({releases:feed?.releases||[],rows:report?.rows,at:new Date().toLocaleTimeString()})
   })
   return ()=>c.abort()
 },[tick,token])
 const latest=data?.releases[0], b=latest?.build, rows=data?.rows||[]
 const current=r=>r.build===b, upgraded=r=>current(r)&&r.first<b
 const posted=r=>r.posted===b, tapped=r=>r.tapped===b
 const filters={"All":()=>true,"On latest":current,"Upgraded":upgraded,"Older":r=>r.build<b,"Alert posted":posted,"Tapped":tapped}
 const [settled,settle]=useState('')
 useEffect(()=>{
   if(!search){settle('');return}
   const timer=setTimeout(()=>settle(search),160)
   return ()=>clearTimeout(timer)
 },[search])
 const shown=useMemo(()=>rows.filter(r=>filters[filter](r)&&r.email.toLowerCase().includes(settled.trim().toLowerCase())),[rows,filter,settled,b])
 const count=test=>data?.rows&&b>=4112?rows.filter(test).length:"—"
 return <div className="board"><section className="os-report">
 <header><div><small>SUPER ADMIN　 /　 ANDROID</small><h1>NETASH_OS</h1></div>
 <div><button onClick={()=>reload(tick+1)} disabled={!data}>Refresh</button> <button onClick={close}>Back to projects</button></div></header>
 <details className="os-settings" onToggle={e=>e.currentTarget.open && openPilot(true)}>
  <summary>App settings · Build 4142</summary>
  {pilot&&<PilotLayout token={token}/>}
 </details>
 <details className="os-settings" onToggle={e=>e.currentTarget.open && show(true)}>
  <summary>App settings · Test build 4138</summary>
  {configure&&<AppLayout token={token}/>}
 </details>
 {!data?<StudioLoading label="Checking releases and reports…"/>:<>
 <p>{latest?"Latest release · v"+latest.version+" · Build "+b:"Release feed unavailable"}　 /　Checked {data.at}</p>
 <div className="os-counts">{[
 ["APK downloads",latest?.downloads??"—","Latest release, including repeats"],
 ["Reporting users",data.rows?.length??"—","One per opted-in account"],
 ["On latest",count(current),"Reported running this build"],
 ["Upgraded",count(upgraded),"Previously reported an older build"],
 ["Alert posted",count(posted),"Android confirmed an active alert"],
 ["Tapped",count(tapped),"Opened from the alert"]
 ].map(([label,n,info])=><article key={label}><span>{label}</span><strong>{n}</strong><p>{info}</p></article>)}</div>
 <p>Downloads include repeat requests. Version and alert counts cover only people who share reports.</p>
 <details><summary>Downloads by release</summary>{data.releases.map(x=><p key={x.build}>v{x.version} · {x.date} · {x.downloads??"Unavailable"} downloads</p>)}</details>
 <h2>Technician accounts</h2>
 {!data.rows?<p role="alert">Private reports unavailable. Refresh or sign in again.</p>:<>
 <div className="os-search"><input type="search" aria-label="Search by email" placeholder="Search by email" value={search} onChange={e=>query(e.target.value)}/><select aria-label="Filter by status" value={filter} onChange={e=>choose(e.target.value)}>{Object.keys(filters).map(k=><option key={k}>{k}</option>)}</select></div>
 {!shown.length?<p>{rows.length?"No matching accounts.":"No accounts have shared a report yet."}</p>:
 <div className="os-scroll"><table><thead><tr>{["Email","Highest build","Latest version","Latest alert","Last report"].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>
 {shown.map(r=><tr key={r.email}><td>{r.email}</td><td>{r.build}</td><td>{!b?"—":upgraded(r)?"Upgraded":current(r)?"Current":r.build<b?"Older":"Ahead"}</td><td>{!b?"—":tapped(r)?"Tapped":posted(r)?"Posted":"No receipt"}</td><td>{new Date(r.seen).toLocaleString()}</td></tr>)}
 </tbody></table></div>}</>}
 </>}
 </section></div>
}
