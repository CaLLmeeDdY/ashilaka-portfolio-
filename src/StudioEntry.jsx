import React,{useEffect,useRef,useState} from 'react'
import {FiArrowLeft,FiArrowRight,FiSliders,FiMail,FiSmartphone,FiMoon,FiSun,FiShield,FiX,FiPause,FiPlay,FiCode,FiUser,FiChevronLeft,FiChevronRight} from 'react-icons/fi'
import {FcGoogle} from 'react-icons/fc'
import NetashMark from './NetashMark'
import MatrixRain from './MatrixRain'
import ArtPicker,{Sculpture,styles,hues,savedStyle} from './ArtPicker'
import StudioLoading from './StudioLoading'
import './studio-entry.css'

const methods={google:['Google',FcGoogle],email:['Email',FiMail],phone:['Phone',FiSmartphone]}
const notes=[
 ['A space for your site.','Open your projects, edit pages and review changes.'],
 ['Review together.','Share a draft and keep feedback with the project.'],
 ['Publish with confidence.','The owner approves each update before it goes live.']
]
export default function StudioEntry({client,providers,busy,restoring=false,message,oauth,send,verify,demo=false,change}){
 const [dark,theme]=useState(()=>{try{return localStorage.getItem('ns-entry')!=='light'}catch{return true}})
 const [step,show]=useState(''),[slide,turn]=useState(()=>savedStyle('shape',styles.length)),[target,type]=useState(''),[code,write]=useState(''),[sent,mark]=useState(false),[wait,tick]=useState(0),[error,warn]=useState(''),[pending,setPending]=useState(false)
 const picker=useRef()
 const [custom,setCustom]=useState(null)
 const [hue,setHue]=useState(()=>savedStyle('hue',hues.length))
 const [rain,setRain]=useState(()=>!savedStyle('dry',2))
 function persist(key,v){try{localStorage.setItem('studio.art.'+key,String(v))}catch{/* private browsing */}}
 function choose(i){setCustom(null);turn(i);persist('shape',i)}
 function tint(i){setHue(i);persist('hue',i)}
 function toggleRain(on){setRain(on);persist('dry',on?0:1)}
 const [paused,pause]=useState(false)
 const terms=useRef(),input=useRef(),art=useRef()
 busy=busy||pending
 const phone=step==='phone'
 useEffect(()=>{if(wait>0){const id=setTimeout(()=>tick(wait-1),1000);return ()=>clearTimeout(id)}},[wait])
 useEffect(()=>{if(step)input.current?.focus()},[step,sent])
 function reset(){show('');type('');write('');mark(false);warn('')}
 function pick(id){
   warn('')
   if(id==='phone'||id==='email'){show(id);return}
   if(demo){warn('Preview only. '+methods[id][0]+' would open in this tab.');return}
   oauth(id)
 }
 async function submit(e){
   e.preventDefault()
   if(busy)return
   const address=phone?target.replace(/[ ()-]/g,'').replace(/^0([17]\d{8})$/, '+254$1').replace(/^254([17]\d{8})$/, '+254$1'):target.trim()
   if(phone&&!/^\+[1-9]\d{7,14}$/.test(address))return warn('Include the country code, for example +254.')
   setPending(true)
   warn('')
   try {
     if(sent){
       if(demo)return warn('Preview only. No account was accessed.')
       await verify(step,address,code)
     }else{
       if(wait)return
       if(!demo)await send(step,address)
       type(address);write('');mark(true);tick(60)
     }
   }catch(err){warn(err.message)}finally{setPending(false)}
 }
 function move(e){
   if(paused||matchMedia('(prefers-reduced-motion: reduce)').matches)return
   const b=art.current.getBoundingClientRect()
   art.current.style.setProperty('--dx',((e.clientX-b.left)/b.width-.5)*38+'px')
   art.current.style.setProperty('--dy',((e.clientY-b.top)/b.height-.5)*38+'px')
 }
 function role(c){
   const Icon=c?FiUser:FiCode
   return <a href={c?'/client':'/admin'} aria-current={client===c?'page':undefined} onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
     e.preventDefault()
     if(!busy && c!==client){reset();change(c)}}}><Icon/>{c?'Client':'Admin'}</a>
 }
 function button(id){
   const [name,Icon]=methods[id],available=providers?.[id]
   return <button key={id} type="button" className={'se-method '+id} disabled={busy||!available} onClick={()=>pick(id)}>
     <Icon aria-hidden="true"/><span>{id==='google'?'Continue with ':''}{name}</span>
     {providers&&!available&&<small>Unavailable</small>}</button>
 }
 return <main className={'se-root'+(dark?' night':'')} data-art={client?'left':'right'}>
  <section className="se-side" aria-labelledby="se-title">
   <header><div className="se-brand"><NetashMark/>NETASH <span>Studio</span></div>
    <button className="se-art-button" type="button" title="Change artwork" aria-label="Change artwork" onClick={()=>picker.current.showModal()}><FiSliders/></button>
    <button aria-label={dark?'Light theme':'Dark theme'} onClick={()=>{theme(!dark);try{localStorage.setItem('ns-entry',dark?'light':'dark')}catch{}}}>{dark?<FiSun/>:<FiMoon/>}</button></header>
   <div className="se-box" aria-busy={!!busy||!providers}>
    {step?<button className="se-back" disabled={busy} onClick={reset}><FiArrowLeft/> Sign-in options</button>:<nav aria-label="Studio workspace" data-role={client?"client":"admin"}>{role(false)}{role(true)}</nav>}
    <h1 id="se-title">{sent?(phone?'Enter your code':'Check your inbox'):step?(phone?'Phone sign-in':'Email sign-in'):'Sign in to Studio'}</h1>
    <p key={client?"client":"admin"} className="se-role-note" aria-live="polite">{sent?(demo?'Preview only. No code was sent.':'Check '+target+(phone?' for a text message.':' for a code or a sign-in link. Open links in this browser tab.')):step?(phone?'Use the number linked to your account.':'Use the email linked to your account.'):client?'Use the account invited to your project.':'Use your administrator account to continue.'}</p>
    {(!providers||restoring)?<StudioLoading kind="login" label={restoring?"Restoring your workspace…":"Loading sign-in methods…"}/>:step?<form onSubmit={submit}>
      <label htmlFor="se-input">{sent?'One-time code':phone?'Phone number':'Email address'}</label>
      <input key={String(sent)} id="se-input" ref={input} required readOnly={busy} type={sent?'text':phone?'tel':'email'} inputMode={sent?'numeric':phone?'tel':'email'} pattern={sent?'[0-9]{6,10}':undefined} maxLength={sent?10:phone?24:254} autoComplete={sent?'one-time-code':phone?'tel':'email'} placeholder={sent?'Enter code':phone?'+254 712 345 678':'you@example.com'} value={sent?code:target} onChange={e=>(sent?write:type)(e.target.value)}/>
      <button className="se-submit" disabled={busy||(!sent&&wait>0)}>{busy?'Please wait…':sent?'Verify code':wait?'Try again in '+wait+'s':(phone?'Send code':'Continue with email')}<FiArrowRight/></button>
      {sent&&<button type="button" className="se-back" disabled={busy} onClick={()=>{mark(false);warn('')}}>Change details or request a new code</button>}
    </form>:<>
     {button('google')}
     <div className="se-rule">or continue with</div>
     <div className="se-pair" style={providers.phone?undefined:{gridTemplateColumns:"1fr"}}>{button('email')}{providers.phone&&button('phone')}</div>
    </>}
    <div className="se-msg" role="status">{error||message||(!providers?'Checking available sign-in methods…':busy?'Connecting…':'')}</div>
    {!step&&providers&&!Object.values(providers).some(Boolean)&&<button className="se-back" onClick={()=>location.reload()}>Retry connection</button>}
   </div>
   <footer><span><FiShield/> Passwordless sign-in</span><button onClick={()=>terms.current.showModal()}>Terms of use</button></footer>
  </section>
  <aside style={{'--play':paused?'paused':'running'}} ref={art} onPointerMove={move} onPointerLeave={()=>{art.current.style.removeProperty('--dx');art.current.style.removeProperty('--dy')}}>
   {rain&&<MatrixRain/>}
   {demo&&<small className="se-preview">DESIGN PREVIEW</small>}
   <div className="se-art" data-tint={custom?.image?0:hue} aria-hidden="true"><Sculpture custom={custom} slide={slide} paused={paused}/></div>
   <div className="se-caption" aria-live="polite"><h2>{notes[slide%notes.length][0]}</h2><p>{notes[slide%notes.length][1]}</p></div>
   <div className="se-slides"><span>0{slide+1}</span><i style={{'--progress':(slide+1)*100/styles.length+'%'}}/>0{styles.length}
   <button aria-label={paused?'Play animation':'Pause animation'} onClick={()=>pause(!paused)}>{paused?<FiPlay/>:<FiPause/>}</button><button aria-label="Previous slide" onClick={()=>choose((slide+styles.length-1)%styles.length)}><FiChevronLeft/></button><button aria-label="Next slide" onClick={()=>choose((slide+1)%styles.length)}><FiChevronRight/></button></div>
  </aside>
  <ArtPicker {...{picker,slide,hue,choose,tint,custom,setCustom,rain,toggleRain}}/>
  <dialog ref={terms} aria-label="Terms of use"><button aria-label="Close terms" onClick={()=>terms.current.close()}><FiX/></button><h2>Terms of use</h2><p>Use your own account and work only on assigned projects. Keep codes and client information private.</p><p>Upload content you have permission to use. Review your draft before submitting it. Published pages are public.</p><p>Check pricing and renewals before ordering hosting or a domain. Contact the Studio administrator for help with access, billing or suspected misuse.</p></dialog>
 </main>
}
