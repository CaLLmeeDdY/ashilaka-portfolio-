import React,{useRef,useState,useEffect} from 'react'
import {FiX,FiUpload,FiCheck} from 'react-icons/fi'
import Silk from './Silk'

export const styles=['Knot','Infinity','Halo','Bloom','Helix','Wave','Netash N']
export const hues=['Cyan','Jade','Ice','Amber','Violet']
export function savedStyle(key,max){
 const fallback=key==='shape'?6:0;
 try{const n=Number(localStorage.getItem('studio.art.'+key)??fallback);return Number.isInteger(n)&&n>=0&&n<max?n:fallback}catch{return fallback}
}
// Read geometry only. Ignore materials, external assets, normals and scripts.
export function geometry(text){
 const points=[],lines=[]
 for(const line of text.split(/\r?\n/)){
  const [kind,...args]=line.trim().split(/\s+/)
  if(kind==='v'){
   const v=args.slice(0,3).map(Number)
   if(v.length!==3||v.some(x=>!Number.isFinite(x)||Math.abs(x)>1e8))throw Error()
   points.push(v)
  }else if(kind==='f'||kind==='l'){
   const ids=args.map(x=>Number(x.split('/')[0])).map(n=>n<0?points.length+n:n-1)
   if(ids.some(i=>!Number.isInteger(i)||i<0||i>=points.length))throw Error()
   for(let i=1;i<ids.length;i++)lines.push([ids[i-1],ids[i]])
   if(kind==='f'&&ids.length>=3)lines.push([ids.at(-1),ids[0]])
  }
  if(points.length>10000||lines.length>30000)throw Error()
 }
 if(!lines.length)throw Error()
 const axes=[0,1,2].map(i=>points.map(p=>p[i]))
 const center=axes.map(ns=>(Math.min(...ns)+Math.max(...ns))/2)
 const scale=Math.max(...points.map(p=>Math.hypot(...p.map((v,i)=>v-center[i]))))
 if(!scale)throw Error()
 return {points:points.map(p=>p.map((v,i)=>(v-center[i])/scale)),lines}
}
function Wire({model,paused}){
 const canvas=useRef()
 useEffect(()=>{
  const ctx=canvas.current.getContext('2d')
  if(!ctx)return
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  let id,last=-100,angle=.42
  function paint(t){
   if(t-last>=45){
    const cos=Math.cos(angle),sin=Math.sin(angle)
    const dots=model.points.map(([x,y,z])=>{
      const depth=z*cos-x*sin,scale=345/(1-depth*.18)
      return [400+scale*(x*cos+z*sin),400-scale*(y*.95-depth*.27)]
    })
    ctx.clearRect(0,0,800,800);ctx.strokeStyle='#71f4dbb0';ctx.lineWidth=1.65;ctx.beginPath()
    for(const [a,b] of model.lines){ctx.moveTo(...dots[a]);ctx.lineTo(...dots[b])}
    ctx.stroke();last=t;angle+=.018
   }
   if(!paused&&!reduce.matches)id=requestAnimationFrame(paint)
  }
  paint(0)
  return ()=>cancelAnimationFrame(id)
 },[model,paused])
 return <canvas width="800" height="800" className="se-object" ref={canvas}/>
}
export function Sculpture({custom,slide,paused}){
 if(custom?.model)return <Wire model={custom.model} paused={paused}/>
 if(custom?.image)return <img alt="" className="se-object" src={custom.image}/>
 return <Silk shape={slide}/>
}
export default function ArtPicker({picker,slide,hue,choose,tint,custom,setCustom,rain,toggleRain}){
 const [issue,warn]=useState('')
 const input=useRef()
 async function load(e){
  const file=e.target.files?.[0];e.target.value=''
  if(!file)return
  warn('')
  try{
   if(file.size>2000000)throw Error()
   if(/\.obj$/i.test(file.name))setCustom({model:geometry(await file.text())})
   else{
    if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error()
    const bitmap=await createImageBitmap(file)
    if(bitmap.width*bitmap.height>16000000){bitmap.close();throw Error()}
    const c=document.createElement('canvas'),k=Math.min(1,1200/Math.max(bitmap.width,bitmap.height))
    c.width=Math.max(1,Math.round(bitmap.width*k));c.height=Math.max(1,Math.round(bitmap.height*k))
    c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);bitmap.close()
    setCustom({image:c.toDataURL('image/png')})
   }
   picker.current.close()
  }catch{warn('Choose a JPG, PNG, WebP or a simple OBJ mesh up to 2 MB and 10,000 vertices.')}
 }
 return <dialog ref={picker} className="se-picker" aria-label="Artwork settings" onClose={()=>warn('')}>
  <button aria-label="Close artwork settings" onClick={()=>picker.current.close()}><FiX/></button>
  <h2>Studio artwork</h2>
  <p>Choose a shape and colour for this browser.</p>
  <div className="se-options">{styles.map((name,i)=><button key={name} aria-pressed={!custom&&i===slide} onClick={()=>{choose(i);warn('')}}>{name}{!custom&&i===slide&&<FiCheck/>}</button>)}</div>
  <div className="se-tints">{hues.map((name,i)=><button key={name} aria-label={name} title={name} aria-pressed={hue===i} onClick={()=>tint(i)}>{i===hue&&<FiCheck/>}</button>)}</div>
  <label><input type="checkbox" checked={rain} onChange={e=>toggleRain(e.target.checked)}/> Matrix rain</label>
  <input type="file" ref={input} hidden accept=".obj,image/png,image/jpeg,image/webp" onChange={load}/>
  <button className="se-upload" onClick={()=>input.current.click()}><FiUpload/> Use an image or 3D model</button>
  <p>JPG, PNG, WebP or OBJ · 2 MB max. Files stay in this tab until you reload.</p>
  {issue&&<p role="alert">{issue}</p>}
  <button className="se-submit" onClick={()=>picker.current.close()}>Done</button>
 </dialog>
}
