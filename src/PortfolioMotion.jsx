import {useMemo,useEffect,useRef,useState} from 'react'
import {FiSearch,FiX,FiArrowDownRight} from 'react-icons/fi'
import './portfolio-motion.css'

export function currentMode(fallback){
  try { if(window===parent) return localStorage.getItem('ns-entry') || localStorage.getItem('netash-theme') || fallback }
  catch { /* use the site's default */ }
  return fallback
}

export function PortfolioSkeleton(){
  return <div role="status" aria-label="Opening portfolio" className={'pf-boot '+currentMode('dark')}>
    <div><b/><i/><i/><i/></div>
    <section><i/><b/><i/><i/><i/><em/></section><aside/>
  </div>
}

const entries=[
 ['home','Home','Edwin Ashilaka Ouma NETASH developer technician'],
 ['equipment','Hardware lab','equipment routers switches olt fibre fiber'],
 ['projects','Projects','products work'],
 ['studio','Netash Studio','website design client sign in admin demo'],
 ['android-release','Download NETASH_OS','android apk install update 4142'],
 ['speed-preview','App screenshots','speed test Wi-Fi cable guide gallery'],
 ['field-notes','Field notes','network troubleshooting'],
 ['technician-hub','Technician Hub','technicians chat hotspot pppoe'],
 ['expertise','Services','expertise network Wi-Fi installation CCTV consultation'],
 ['experience','Experience','career history'],
 ['about','About Edwin','about netash'],
 ['contact','Contact','quote email whatsapp phone']
]
const clean=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'')
export function matches(rows,q){
  const words=q.trim().toLowerCase().split(/\s+/).map(clean)
  return rows.filter(row=>words.every(word=>row.index.includes(word)))
}
export function PortfolioSearch({root}){
  const dialog=useRef(null),input=useRef(null),list=useRef(null)
  const [rows,setRows]=useState(null),[query,setQuery]=useState('')
 const [settled,settle]=useState('')
 useEffect(()=>{
   if(!query){settle('');return}
   const timer=setTimeout(()=>settle(query),160)
   return ()=>clearTimeout(timer)
 },[query])
 const needle=settled
 const results=useMemo(()=>matches(rows||[],needle),[rows,needle])
  const waiting=!rows||needle!==query
  function open(){
    if(document.querySelector('dialog[open]'))return
    setQuery('');setRows(null)
    dialog.current.showModal()
    input.current.focus()
    requestAnimationFrame(()=>{
      if(!dialog.current?.open)return
      const index=[]
      for(const [id,title,aliases] of entries){
        const section=root.current.querySelector('#'+id)
        if(!section || section.closest('[hidden]'))continue
        const copy=id==='projects'?'':[...section.querySelectorAll('h2,h3,summary')].map(el=>el.textContent).join(' ')
        index.push({id,title,index:clean([title,aliases,copy].join(' '))})
      }
      setRows(index)
    })
  }
  useEffect(()=>{
    function shortcut(e){
      if(e.defaultPrevented||e.isComposing||e.altKey||e.repeat||e.target.closest('input,textarea,select,[contenteditable],dialog'))return
      if((e.key==='/'&&!e.metaKey&&!e.ctrlKey)||((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k')){
        e.preventDefault();open()
      }
    }
    window.addEventListener('keydown',shortcut)
    return ()=>window.removeEventListener('keydown',shortcut)
  },[])
  function jump(id){
    const el=root.current.querySelector('#'+id)
    if(!el)return
    dialog.current.close()
    if(el.tagName==='DETAILS')el.open=true
    if(!el.hasAttribute('tabindex'))el.tabIndex=-1
    el.focus({preventScroll:true})
    if(location.hash!=='#'+id)location.hash=id
    else el.scrollIntoView({block:'start'})
  }
  function keys(e){
    const items=[...list.current.querySelectorAll('button')]
    if(!items.length||waiting)return
    if(e.target===input.current&&e.key==='Enter'&&!e.nativeEvent.isComposing){e.preventDefault();jump(results[0].id)}
    if(['ArrowDown','ArrowUp'].includes(e.key)){
      e.preventDefault()
      const i=items.indexOf(e.target)
      const next=i+(e.key==='ArrowDown'?1:-1)
      ;(next<0||next>=items.length?input.current:items[next]).focus()
    }
  }
  return <>
    <button className="pf-find" type="button" onClick={open} aria-label="Search portfolio" aria-haspopup="dialog" title="Search portfolio (Ctrl K)"><FiSearch/></button>
    <dialog className="pf-search" aria-label="Search portfolio" ref={dialog} onKeyDown={keys}
      onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}>
      <div>
        <label><FiSearch/><input type="search" ref={input} value={query} onChange={e=>setQuery(e.target.value)} aria-label="Search sections" placeholder="Search projects, services or downloads" />
        </label>
        <button aria-label="Close search" onClick={()=>dialog.current.close()}><FiX/></button>
      </div>
      <section ref={list} aria-busy={waiting}>
        {waiting?<div className="pf-pending" role="status" aria-label="Searching"><i/><i/><i/></div>:
        results.length?results.map(({id,title})=><button key={id} onClick={()=>jump(id)}>{title}<FiArrowDownRight/></button>):
        <p role="status">No matching sections. Try “Wi-Fi” or “Studio”.</p>}
      </section>
    </dialog>
  </>
}

export function motion(root){
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  const watch='main .section, .studio-work, #netash-os, #field-notes, .hero .headline'
  let observer
  if('IntersectionObserver' in window){
    observer=new IntersectionObserver(entries=>{
      for(const {target,isIntersecting} of entries){
        if(!isIntersecting)continue
        observer.unobserve(target)
        if(!reduce.matches)target.animate?.([{opacity:.65,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:390,easing:'cubic-bezier(.2,.8,.2,1)'})
      }
    })
    root.querySelectorAll(watch).forEach(el=>observer.observe(el))
  }
  const tabs=new MutationObserver(records=>{
    if(reduce.matches)return
    for(const {target} of records){
      if(target.getAttribute('aria-pressed')!=='true')continue
      const panel=target.closest('.nx-launch,.tech-panel,.hub-tour,.studio-demo')
      const body=panel?.querySelector('.nx-notes,.tech-body,figure,.demo-switch ~ div:not([hidden])')
      body?.animate?.([{opacity:.5,transform:'translateX(9px)'},{opacity:1,transform:'none'}],{duration:260,easing:'ease-out'})
    }
  })
  tabs.observe(root,{subtree:true,attributes:true,attributeFilter:['aria-pressed']})
  return ()=>{observer?.disconnect();tabs.disconnect()}
}
