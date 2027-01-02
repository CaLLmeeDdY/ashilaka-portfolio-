import {useEffect,useState} from 'react'
import {FiGrid,FiExternalLink,FiRefreshCw,FiLock,FiDatabase,FiSmartphone,FiGlobe,FiServer,FiSearch,FiBox,FiArrowRight} from 'react-icons/fi'
import {api,pathFor} from './store'
import './owner-home.css'

const icons={Database:FiDatabase,Android:FiSmartphone,Hosting:FiServer,Website:FiGlobe}
const format = stamp => new Date(stamp).toLocaleString('en-KE',{timeZone:'Africa/Nairobi',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
function Link({href,children}) {
  if(!/^https:\/\/(netash\.co\.ke|loracyang\.netash\.co\.ke|github\.com|vercel\.com|supabase\.com|shule-erp2026\.vercel\.app|netash-utility\.vercel\.app)\//.test(href))return null
  return <a href={href} target="_blank" rel="noopener noreferrer">{children}<FiExternalLink aria-hidden="true"/></a>
}
function Resource({entry,navigate}){
  const [name,kind,...actions]=entry
  const Icon=icons[kind]||FiBox
  return <article>
    <div className="oh-cap"><Icon/>{name==='Financial'?'Private ledger':kind}</div>
    <h3>{name}</h3>
    <div className="oh-actions">
      {name==='Financial'&&<button onClick={()=>navigate('finance')}>Open Financial <FiArrowRight/></button>}
      {kind==='Android'&&<button onClick={()=>navigate('app-reports')}>App controls <FiArrowRight/></button>}
      {actions.map((label,i)=>i%2?null:<Link key={label} href={actions[i+1]}>{label}</Link>)}
    </div>
  </article>
}
export default function OwnerHome({token,enter,navigate,busy,msg,unsaved}){
  const [state,setState]=useState(null),[tick,retry]=useState(0)
  const [tab,pick]=useState('All'),[query,search]=useState('')
  const data=state?.session===token?state.result:null
  useEffect(()=>{
    let active=true,serial=0
    async function check(){
      if(document.hidden)return
      const id=++serial
      try{
        const result=await api('/rest/v1/rpc/studio_owner_overview',token,{})
        if(!Array.isArray(result?.sites)||!Array.isArray(result.resources))throw Error()
        if(active&&id===serial)setState({session:token,result})
      }catch{if(active&&id===serial)setState({session:token,result:false})}
    }
    function visibility(){
      if(document.hidden){serial++;setState(null)}
      else check()
    }
    check()
    document.addEventListener('visibilitychange',visibility)
    const timer=setInterval(check,60000)
    return ()=>{active=false;clearInterval(timer);document.removeEventListener('visibilitychange',visibility)}
  },[token,tick])
  const reload=()=>{setState(null);retry(n=>n+1)}
  if(!data)return <main className="board oh">
    {data===false?<div role="alert"><h1>Owner access unavailable</h1><p>Refresh or sign in with your publishing account.</p><button onClick={reload}>Retry</button> <button onClick={()=>navigate('projects')}>My websites</button></div>:
    <div className="oh-loading" role="status" aria-label="Checking owner access"><i/><i/><i/></div>}
  </main>
  const published=data.sites.filter(s=>s.published).length
  const pending=data.sites.filter(s=>s.submitted).length
  const needle=query.toLowerCase().trim()
  const sites=data.sites.filter(s=>['All','Websites'].includes(tab)&&[s.slug,s.name,s.domain,s.published?'published':'draft'].join(' ').toLowerCase().includes(needle))
  const apps=data.resources.filter(([name,type])=>(tab==='All'||tab===(['Database','Hosting'].includes(type)?'Infrastructure':'Apps'))&&(name+' '+type).toLowerCase().includes(needle))
  const choose=t=>{pick(t);search('')}
  return <main className="board oh">
    <header className="oh-head">
      <div><div className="oh-cap"><FiLock/>Publishing owner</div><h1>Project overview</h1>
      <p>Updated {format(data.checked)} EAT</p></div>
      <div className="oh-actions"><button onClick={reload}><FiRefreshCw/> Refresh</button><button disabled={busy} onClick={()=>enter('netash','new')}>New website</button></div>
    </header>
    {msg&&<p role="status">{msg}</p>}
    {unsaved&&<p role="status">Unsaved changes in {unsaved}. <button onClick={()=>enter(unsaved,'edit')}>Resume editing</button></p>}
    <div className="oh-totals">
      {[[published,'Published','Live'],[data.sites.length-published,'Private drafts','Private'],[pending,'Review queue','For review'],[data.clients,'Linked clients',null]].map(([n,label,id])=>
        <button key={label} onClick={()=>id?navigate('projects',id):choose('Websites')}><span>{label} <FiArrowRight/></span><b>{n}</b></button>)}
    </div>
    <div className="oh-tools"><div className="oh-actions">
      {['All','Websites','Apps','Infrastructure','Security'].map(t=><button key={t} aria-pressed={tab===t} onClick={()=>choose(t)}>{t}</button>)}
    </div>
    {tab!=='Security'&&<label><FiSearch/><input type="search" aria-label="Find a project" placeholder="Find a project" value={query} onChange={e=>search(e.target.value)}/></label>}</div>
    {tab==='Security'?<>
      <h2>Access & activity</h2>
      <div className="oh-grid">
        <article><div className="oh-cap"><FiLock/>Studio access</div><h3>{data.otherAdmins} additional administrators</h3><p>Only your publishing account can open this overview. Manage individual assignments under Websites.</p>
          <div className="oh-actions"><button onClick={()=>navigate('admins')}>Administrators</button><button onClick={()=>choose('Websites')}>Client access</button></div></article>
        {data.resources.filter(r=>r[1]==='Database').map(r=><Resource key={r[0]} entry={r} navigate={navigate}/>)}
      </div>
      <h2>Recent Studio activity</h2>
      {!data.events.length&&<p>No recorded events.</p>}
      {data.events.map((e,i)=><div key={i} className="oh-event"><strong>{e.operation.replaceAll('_',' ')}</strong><span>{e.site||'Workspace'}</span><time dateTime={e.occurred}>{format(e.occurred)} EAT</time></div>)}
    </>:<>
      {!!sites.length&&<><h2>Websites</h2><div className="oh-grid">
        {sites.map(s=><article key={s.slug}>
          <div className="oh-cap"><FiGlobe/>{s.published?'Published':'Private draft'}{s.submitted&&(s.current?' · In review':' · Draft updated')}</div>
          <h3>{s.slug==='netash'?'NETASH Portfolio':s.name}</h3>
          <p>{s.slug}{s.domain?' · '+s.domain:''}</p>
          <p>{s.clients} assignments · {s.editing} editable</p>
          <div className="oh-actions">
            <button disabled={busy} onClick={()=>enter(s.slug,'edit')}>Edit</button>
            {s.published&&<Link href={'https://netash.co.ke'+pathFor(s.slug)}>Visit</Link>}
            {s.slug!=='netash'&&<button disabled={busy} onClick={()=>enter(s.slug,'Clients')}>Clients</button>}
            <button disabled={busy} onClick={()=>enter(s.slug,'Hosting')}>Hosting</button>
            <button disabled={busy} onClick={()=>enter(s.slug,'History')}>History</button>
          </div>
        </article>)}
      </div></>}
      {!!apps.length&&<><h2>{tab==='All'?'Apps & infrastructure':tab}</h2>
        <p>External services open in a new tab and use their own sign-in.</p>
        <div className="oh-grid">{apps.map(r=><Resource key={r[0]} entry={r} navigate={navigate}/>)}</div></>}
      {!sites.length&&!apps.length&&<p role="status">No projects match this search. <button onClick={()=>choose('All')}>Show all</button></p>}
    </>}
    <footer><button onClick={()=>navigate('projects')}><FiGrid/> Website workspace</button></footer>
  </main>
}
