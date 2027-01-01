import React,{useEffect,useRef,useState} from 'react'
import {FiPause,FiPlay,FiArrowRight,FiChevronRight,FiCode,FiCopy,FiEdit3,FiExternalLink,FiFolder,FiGlobe,FiGrid,FiInbox,FiLayers,FiList,FiLock,FiMoreHorizontal,FiPlus,FiRefreshCw,FiSearch,FiServer,FiShield,FiUsers,FiX} from 'react-icons/fi'
import {pathFor} from './siteAddress.js'
import StudioLoading from './StudioLoading'
import LiveAddress from './LiveAddress'
import Silk from './Silk'
import {Sky} from './Identity'
import MatrixRain from './MatrixRain'

export function selectProjects(projects, filter, query, order, ready){
 const needle=query.trim().toLowerCase()
 const list=projects.filter(p=>{
   if(filter==='Live'&&(!ready||!p.live))return false
   if(filter==='Private'&&(!ready||p.live))return false
   if(filter==='For review'&&!p.status)return false
   if(filter==='Editable'&&!p.editable)return false
   if(filter==='Review only'&&!p.review)return false
   return (p.name+' '+p.slug+' '+p.status).toLowerCase().includes(needle)
 })
 if(order==='az')list.sort((a,b)=>a.name.localeCompare(b.name))
 if(order==='priority'){
   const rank=p=>p.uncommitted?0:p.status?1:p.review?2:3
   list.sort((a,b)=>rank(a)-rank(b))
 }
 return list
}
function Lines({slug}){
 const n=[...slug].reduce((h,c)=>(h*31+c.charCodeAt(0))%127,0)
 return <svg aria-hidden="true" className="pd-lines" viewBox="0 0 420 100" preserveAspectRatio="none">
  {Array.from({length:22},(_,i)=><path key={i} d={`M-10 ${34+i*3} C120 ${-22+n+i*2} 145 ${150-n-i*4} 230 ${62-i*2} S365 ${n-i*2} 440 ${4+i*5}`} fill="none" stroke="currentColor" strokeWidth=".85" opacity={.24+i*.024}/>)}
 </svg>
}
function State({p,ready}){
 const Icon=p.live?FiGlobe:FiLock
 return <span className={'pd-state '+(ready&&p.live?'public':'')}>{ready?<><Icon/>{p.live?'Live':'Private'}</>:'Unverified'}</span>
}
export default function ProjectDesk({manager,founder,profile,email,projects,views,filter,pick,ready,issue,busy,msg,enter,openReview,refresh,pendingCount}){
 const [query,search]=useState(''),[order,sort]=useState('priority'),[list,layout]=useState(false)
 const [rest,pause]=useState(false)
 const [detail,inspect]=useState(''),[term,find]=useState(''),[copied,feedback]=useState('')
 const dialog=useRef(),jump=useRef(),field=useRef(),quick=useRef()
 const selected=projects.find(p=>p.slug===detail)
 const [settled,settle]=useState('')
 useEffect(()=>{
   if(!query){settle('');return}
   const timer=setTimeout(()=>settle(query),120)
   return ()=>clearTimeout(timer)
 },[query])
 const searching=!!query&&query!==settled
 const loading=(!ready&&!issue)||searching||busy
 const visible=loading?[]:selectProjects(projects,filter,query,order,ready)
 const options=selectProjects(projects,'All',term,'priority',ready)
 const display=profile.name|| (founder?'Edwin':email?.split('@')[0]||'Client')
 const editable=projects.find(p=>p.editable&&p.uncommitted)||projects.find(p=>p.editable&&!p.review)
 const waiting=projects.find(p=>p.review)
 const role=founder?'Owner':manager?'Administrator':'Client'
 const scope=views.find(v=>v[0]===filter)?.[1]||'Projects'
 function show(p){
   jump.current?.close()
   inspect(p.slug);feedback('')
 }
 useEffect(()=>{if(detail&&selected&&!dialog.current.open)dialog.current.showModal()},[detail,selected])
 useEffect(()=>{search('')},[filter])
 function launch(){
   find('');jump.current.showModal();quick.current.focus()
 }
 useEffect(()=>{
   function keys(e){
     if(e.defaultPrevented||document.querySelector('dialog[open]'))return
     if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();launch()}
     if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.target.closest('input,textarea,select,[contenteditable]')){e.preventDefault();field.current?.focus()}
   }
   window.addEventListener('keydown',keys)
   return ()=>window.removeEventListener('keydown',keys)
 },[])
 function primary(p){
   if(busy)return
   if(p.review)return openReview(p.review)
   if(p.editable)enter(p.slug,founder&&p.status&&!p.uncommitted?'review':'edit')
 }
 function action(p){return p.review?'Review site':p.uncommitted?'Resume editing':founder&&p.status?'Open submission':'Edit site'}
 function choose(id){pick(id);search('')}
 function close(){dialog.current?.close();inspect('')}
 function run(fn){close();fn()}
 async function copy(p){
   try{await navigator.clipboard.writeText('https://netash.co.ke'+pathFor(p.slug));feedback('Link copied')}
   catch{feedback('Select the address above to copy it.')}
 }
 return <div className="pd">
  <div className="pd-bar">
   <div><FiCode/> Studio <FiChevronRight/> <b>{manager?'Projects':'My websites'}</b></div>
   <button className="pd-jump" onClick={launch}><FiSearch/> Jump to project <kbd>⌘ / Ctrl K</kbd></button>
   <span className="pd-who"><FiShield/>{role}</span>
  </div>
  <div className="pd-main">
   <section className="pd-hero">
    <div className="pd-art" aria-hidden="true" data-still={rest||profile.scene==="Still"}>{profile.scene==='Waves'?<Sky scene={rest?'Still':'Waves'}/>:<>{profile.scene!=='Still'&&<MatrixRain/>}{profile.scene!=='Matrix'&&<Silk shape={manager?0:1}/>}</>}</div>
    {profile.scene!=="Still"&&<button className="pd-motion" aria-pressed={rest} title={rest?"Resume animation":"Pause animation"} aria-label={rest?"Resume animation":"Pause animation"} onClick={()=>pause(!rest)}>{rest?<FiPlay/>:<FiPause/>}</button>}
    <div className="pd-intro">
     <small><i/> {manager?'Studio overview':'Client workspace'} / {display}</small>
     <h1>{manager?'Project overview':'Your websites'}</h1>
     <p>{founder?(pendingCount?pendingCount+' '+(pendingCount===1?'submission needs':'submissions need')+' your review before publication.':'No submissions are waiting for your approval.'):manager?'Manage drafts and send changes to the owner for approval.':editable?'Edit your draft, then submit it to Edwin for approval.':'Review shared sites and leave feedback for Edwin.'}</p>
     <div className="pd-actions">
      {manager?<><button className="pd-primary" disabled={busy} onClick={()=>enter('netash','new')}><FiPlus/> New project</button>
       {founder&&pendingCount>0?<button onClick={()=>choose('For review')}><FiInbox/> Review queue</button>:<button disabled={busy} onClick={()=>enter('netash','templates')}><FiLayers/> Templates</button>}</>:
       <>{editable&&<button className="pd-primary" disabled={busy} onClick={()=>primary(editable)}><FiEdit3/> {editable.uncommitted?'Resume edits':'Open editor'}</button>}
       {waiting&&<button disabled={busy} onClick={()=>primary(waiting)}><FiInbox/> Review site</button>}</>}
     </div>
    </div>
   </section>
   <div className="pd-counts" aria-label="Project filters">
    {views.map(([id,label,Icon,count])=><button key={id} aria-pressed={filter===id} onClick={()=>choose(id)}><Icon/><span>{label}</span><b>{count}</b></button>)}
   </div>
   <div className="pd-tools">
    <h2>{scope}</h2>
    <div className="pd-search"><FiSearch/><input ref={field} type="search" aria-label="Find project" placeholder="Search projects" value={query} onChange={e=>search(e.target.value)}/>{!query&&<kbd>/</kbd>}</div>
    <select aria-label="Order projects" value={order} onChange={e=>sort(e.target.value)}><option value="priority">Priority</option><option value="az">Name A–Z</option><option value="original">Default</option></select>
    <button aria-label="Refresh projects" title="Refresh projects" disabled={busy} onClick={refresh}><FiRefreshCw/></button>
    <div className="pd-switch"><button title="Grid view" aria-label="Grid view" aria-pressed={!list} onClick={()=>layout(false)}><FiGrid/></button><button title="List view" aria-label="List view" aria-pressed={list} onClick={()=>layout(true)}><FiList/></button></div>
   </div>
   <div className="pd-status" role="status">{busy?'Working…':searching?'Searching…':issue||msg||(!ready?'Checking publication status…':query?visible.length+' matches':'')}</div>
   {loading&&<StudioLoading kind={list?'search':'projects'} label={searching?'Searching projects…':'Loading projects…'}/>}
   <div className={'pd-projects'+(list?' rows':'')}>
    {visible.map(p=><article key={p.slug}>
     <div className="pd-cover"><Lines slug={p.slug}/><span>{p.name.slice(0,2).toUpperCase()}</span><State p={p} ready={ready}/></div>
     <div className="pd-meta">
      <small>{p.review?'Review only':p.slug==='netash'?'Main portfolio':manager?'Client project':'Editor'}{p.revision!=null?' / rev '+String(p.revision).slice(0,10):''}</small>
      <h3><button onClick={()=>show(p)}>{p.name}</button></h3>
      <code>{ready&&p.live?'netash.co.ke'+pathFor(p.slug):'/'+p.slug}</code>
      <div className="pd-flags">{list&&<State p={p} ready={ready}/>}{p.status&&<span><FiInbox/> {p.status}</span>}{p.uncommitted&&<span>Unsaved edits</span>}</div>
     </div>
     <div className="pd-actions">
      <button disabled={busy||(!p.review&&!p.editable)} onClick={()=>primary(p)}>{action(p)} <FiArrowRight/></button>
      {ready&&p.live&&<a href={'https://netash.co.ke'+pathFor(p.slug)} target="_blank" rel="noreferrer" title="View live site" aria-label={'View live '+p.name}><FiExternalLink/></a>}
      <button title="Project details and actions" aria-label={'Details for '+p.name} onClick={()=>show(p)}><FiMoreHorizontal/></button>
     </div>
    </article>)}
   </div>
   {!loading&&!visible.length&&<div className="pd-empty"><FiFolder/><h3>{projects.length?'No matching projects':'No projects assigned'}</h3>{projects.length?<button onClick={()=>choose('All')}>Clear filters</button>:<p>Contact the Studio owner to check your invitation.</p>}</div>}
   <div className="pd-bottom"><FiShield/>{founder?'Only you can approve and publish.':'Only the Studio owner can approve and publish.'}</div>
  </div>
  <dialog ref={jump} aria-label="Jump to project" className="pd-dialog" onClick={e=>{if(e.target===jump.current)jump.current.close()}}>
   <div><header><b>Jump to project</b><button aria-label="Close" onClick={()=>jump.current.close()}><FiX/></button></header>
   <input ref={quick} type="search" placeholder="Name or slug" aria-label="Search all projects" value={term} onChange={e=>find(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&options.length)show(options[0])}}/>
   {!ready&&!issue?<StudioLoading kind="search"/>:options.map(p=><button className="pd-option" key={p.slug} onClick={()=>show(p)}><FiFolder/>{p.name}<FiChevronRight/></button>)}
   {(ready||issue)&&!options.length&&<p>No matches</p>}</div>
  </dialog>
  {selected&&<dialog className="pd-dialog pd-details" ref={dialog} aria-label="Project details" onClose={()=>inspect('')} onClick={e=>{if(e.target===dialog.current)close()}}>
   <div><header><small>Project details</small><button aria-label="Close project details" onClick={close}><FiX/></button></header>
   <h2>{selected.name}</h2>
   <dl>{[['Project ID',selected.slug],['Access',selected.review?'Review only':role==='Client'?'Editor':role],['Publication',<State key="state" p={selected} ready={ready}/>],['Draft revision',selected.revision??'Unavailable'],['Review',selected.status|| (manager?'No open submission':selected.review?'Review requested':'Owner approval required')]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
   {ready&&selected.live&&<><p><LiveAddress slug={selected.slug} live/></p><button onClick={()=>copy(selected)}><FiCopy/> Copy portfolio link</button> <span role="status">{copied}</span></>}
   {selected.status==='Resubmission needed'&&<p>The draft changed after submission. A fresh submission is needed before approval.</p>}
   <button className="pd-option pd-primary" disabled={busy||(!selected.review&&!selected.editable)} onClick={()=>run(()=>primary(selected))}><FiArrowRight/>{action(selected)}</button>
   {selected.editable&&!selected.review&&<>
     {founder&&selected.slug!=='netash'&&<button className="pd-option" disabled={busy} onClick={()=>run(()=>enter(selected.slug,'Clients'))}><FiUsers/> Client access</button>}
     <button className="pd-option" disabled={busy} onClick={()=>run(()=>enter(selected.slug,'Hosting'))}><FiServer/> Hosting</button>
     {!manager&&selected.slug!=='netash'&&<><button className="pd-option" disabled={busy} onClick={()=>run(()=>enter(selected.slug,'templates'))}><FiLayers/> Templates</button>
     <button className="pd-option" disabled={busy} onClick={()=>run(()=>enter(selected.slug,'clone'))}><FiCopy/> Clone Mode</button></>}
   </>}
   </div>
  </dialog>}
 </div>
}
