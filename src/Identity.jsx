import React,{useEffect,useRef,useState} from 'react'
import {api} from './store'
import './workspace.css'
import Orbit from './Orbit'

const scenes=['Orbit','Matrix','Waves','Still']
const remember='netash-login-motion'
function savedScene(){
  try{const m=localStorage.getItem(remember);if(scenes.includes(m))return m}catch{}
  return 'Orbit'
}
export function Sky({scene,plum=false}){
  const canvas=useRef(null)
  useEffect(()=>{
    const el=canvas.current,c=el.getContext('2d')
    if(!c)return
    let t=0,w,h,x=0,y=0,frame,visible=true
    const motion=matchMedia('(prefers-reduced-motion: reduce)')
    const color=plum?'184,153,255':'64,241,217'
    const ink=a=>'rgba('+color+','+a+')'
    const still=()=>motion.matches||scene==='Still'
    function draw(){
      c.clearRect(0,0,w,h)
      const s=t*.001
      if(scene==='Matrix'){
        c.font='13px monospace'
        for(let i=0;i<w/15;i++){
          const k=(i*159+s*(28+i*37%88))%(h+200)
          for(let j=0;j<13;j++){
            c.fillStyle=j?ink((13-j)*.06):'#fff'
            c.fillText('01F4E7AB'[(j+i+Math.floor(s*4))%8],i*15,k-j*15)
          }
        }
        return
      }
      if(scene==='Waves'){
        for(let j=0;j<36;j++){
          c.beginPath()
          for(let i=0;i<=w+5;i+=5)c.lineTo(i,h*(.24+j*.015+.16*Math.sin(i*.012+j*.12+s)+.08*Math.sin(i*.023-s)))
          c.strokeStyle=ink(.13+j*.015);c.stroke()
        }
        return
      }
      const cx=w*(.52+.04*x),cy=h*(.49+.03*y),r=Math.min(w*.31,h*.32)
      for(let i=0;i<120;i++){
        c.fillStyle=ink(.3+.22*Math.sin(i+s))
        c.fillRect(i*439.3%w,i*717.1%h,1.5,1.5)
      }
      const glow=c.createRadialGradient(cx,cy,0,cx,cy,r*1.6)
      glow.addColorStop(0,ink(.04));glow.addColorStop(.55,ink(.16));glow.addColorStop(1,ink(0))
      c.fillStyle=glow;c.fillRect(0,0,w,h)
      const tilt=.42+.25*Math.sin(s*.5)+y*.35
      for(let j=0;j<43;j++){
        const v=Math.PI*(j/42-.5)
        for(let i=0;i<76;i++){
          const u=i*Math.PI/38+s*.29+x*.45+.2*Math.sin(v*5+s)
          const a=Math.cos(u)*Math.cos(v),b=Math.sin(v),z=Math.sin(u)*Math.cos(v)
          const depth=b*Math.sin(tilt)+z*Math.cos(tilt),d=r*3.5/(3.5-depth)
          const m=(b*Math.cos(tilt)-z*Math.sin(tilt))
          const size=.65+Math.max(0,depth)*1.65
          c.fillStyle=ink(.51+depth*.44)
          c.fillRect(cx+d*(a*.94+m*.34),cy+d*(m*.94-a*.34),size,size)
        }
      }
      for(let i=0;i<3;i++){
        c.save();c.translate(cx,cy);c.rotate(-.45+i*.38+Math.sin(s*.32)*.16)
        c.beginPath();c.ellipse(0,0,r*(1.45+i*.055),r*.4,0,0,Math.PI*2);c.strokeStyle=ink(.47);c.stroke()
        const a=s*.56+i*2.3
        c.fillStyle='#fff';c.shadowColor=ink(1);c.shadowBlur=10;c.beginPath();c.arc(Math.cos(a)*r*(1.45+i*.055),Math.sin(a)*r*.4,2.6,0,Math.PI*2);c.fill();c.restore()
      }
    }
    function tick(){clearTimeout(frame);if(!visible||document.hidden)return;draw();if(!still()){t+=42;frame=setTimeout(tick,42)}}
    const box=new ResizeObserver(()=>{
      w=el.clientWidth;h=el.clientHeight
      const ratio=Math.min(2,devicePixelRatio)
      el.width=w*ratio;el.height=h*ratio;c.setTransform(ratio,0,0,ratio,0,0);tick()
    })
    box.observe(el)
    const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;tick()})
    io.observe(el)
    function move(e){if(!still()){x=e.clientX/innerWidth-.5;y=e.clientY/innerHeight-.5}}
    window.addEventListener('pointermove',move)
    document.addEventListener('visibilitychange',tick)
    motion.addEventListener('change',tick)
    return ()=>{box.disconnect();io.disconnect();clearTimeout(frame);window.removeEventListener('pointermove',move);document.removeEventListener('visibilitychange',tick);motion.removeEventListener('change',tick)}
  },[scene,plum])
  return <canvas aria-hidden="true" className="sky" ref={canvas}/>
}
export function LoginArt({client}){
  const [scene,set]=useState(savedScene)
  const orbit=scene==='Orbit'||scene==='Still'
  return <div className="entry-art">
    <a className="studio-brand" href="/" aria-label="NETASH Studio · back to portfolio">
      <svg aria-hidden="true" viewBox="0 0 32 32" width="32" height="32" fill="currentColor"><path d="M2 28V4h6l16 17V4h6v24h-6L8 11v17zM12 4h8v8z"/></svg>
      NETASH <span>Studio</span>
    </a>
    <div className="studio-object" aria-hidden="true">
      {orbit ? <Orbit client={client} still={scene==='Still'}/> : <Sky scene={scene} plum={client}/>}
      {orbit && <svg viewBox="0 0 80 80" fill="none">
        <path d="M8 67V13h13l38 39V13h13v54H59L21 28v39z" fill="currentColor"/>
        <path d="M31 13h17v18z" fill="var(--te)"/>
      </svg>}
    </div>
    <div className="scene-picker" role="group" aria-label="Sign-in animation">
      {scenes.map(s=><button type="button" key={s} aria-pressed={s===scene} onClick={()=>{set(s);try{localStorage.setItem(remember,s)}catch{}}}>{s}</button>)}
    </div>
  </div>
}
export function Avatar({profile}){
  const url=profile?.avatar
  return /^data:image\/(webp|jpeg);base64,[a-z0-9+/=]+$/i.test(url)?<img className="portrait-chip" src={url} alt=""/>:<b className="portrait-chip">{(profile?.name||'N').slice(0,1).toUpperCase()}</b>
}
export function Identity({token,profile,row,saved,email,close}){
  const [p,set]=useState({scene:'Orbit',...profile}),[note,say]=useState(''),[busy,wait]=useState(false)
  const change=patch=>set(v=>({...v,...patch}))
  async function pick(e){
    const file=e.target.files[0]
    if(!file)return
    e.target.value=''
    wait(true)
    try{
      if(!['image/jpeg','image/webp','image/png'].includes(file.type)||file.size>8000000)throw Error()
      const pic=await createImageBitmap(file),size=Math.min(pic.width,pic.height)
      const el=document.createElement('canvas');el.width=el.height=240
      el.getContext('2d').drawImage(pic,(pic.width-size)/2,(pic.height-size)/2,size,size,0,0,240,240);pic.close()
      let url=el.toDataURL('image/webp',.82)
      if(!url.startsWith('data:image/webp'))url=el.toDataURL('image/jpeg',.82)
      if(url.length>150000)throw Error()
      change({avatar:url});say('')
    }catch{say('Use a JPG, WebP or PNG up to 8 MB. Try a smaller photo if needed.')}finally{wait(false)}
  }
  async function save(e){
    e.preventDefault();wait(true)
    try{
      const [record]=row?await api('profiles?rev=eq.'+row.rev,token,{body:p,rev:crypto.randomUUID()},'PATCH'):await api('profiles',token,{body:p})
      if(!record)throw Error('Profile changed. Reopen the dashboard before editing.')
      saved(record);close()
    }catch(err){say(err.message)}finally{wait(false)}
  }
  return <form className="personal box" onSubmit={save}>
    <h2>My profile</h2><p>{email} · Private workspace details. Your sign-in, role and public website stay unchanged.</p>
    <div className="quick"><Avatar profile={p}/><label>Choose avatar<input disabled={busy} type="file" accept="image/png,image/jpeg,image/webp" onChange={pick}/></label>{p.avatar&&<button type="button" onClick={()=>change({avatar:''})}>Remove photo</button>}</div>
    <div className="duo">{Object.entries({name:'Display name',company:'Business',title:'Job title',phone:'Phone',city:'Location',website:'Website'}).map(([k,label])=><label key={k}>{label}<input maxLength={120} value={p[k]||''} onChange={e=>change({[k]:e.target.value})}/></label>)}</div>
    <label>About me<textarea maxLength={500} value={p.bio||''} onChange={e=>change({bio:e.target.value})}/></label>
    <label>Dashboard animation<select value={p.scene} onChange={e=>change({scene:e.target.value})}>{scenes.map(x=><option key={x}>{x}</option>)}</select></label>
    <div className="profile-scene"><Sky scene={p.scene}/></div>
    <p role="status">{note}</p><div className="quick"><button className="go" disabled={busy}>Save profile</button><button type="button" disabled={busy} onClick={close}>Cancel</button></div>
  </form>
}
