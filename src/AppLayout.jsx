import {useEffect,useState} from 'react'
import {api} from './store.js'
import './app-layout.css'

const route='/rest/v1/rpc/studio_layout4137'
const formOf=({drawer,banner,game,scores,academy})=>({drawer,banner,game,scores,academy})
const textOK=s=>s.trim()&&/^[a-zA-Z0-9 &.,()_+/-]{1,32}$/.test(s)

export default function AppLayout({token}){
 const [base,setBase]=useState(null),[form,setForm]=useState(null),[busy,wait]=useState(false)
 const [note,say]=useState(''),[error,fail]=useState('')
 const [past,undo]=useState([]),[future,redo]=useState([])
 const dirty=!!base&&JSON.stringify(form)!==JSON.stringify(formOf(base))
 function change(next){undo([...past.slice(-29),form]);redo([]);setForm(next);say('')}
 function modify(i,patch){
   change({...form,drawer:{...form.drawer,items:form.drawer.items.map((x,j)=>i===j?{...x,...patch}:x)}})
 }
 function move(i,n){
   const items=[...form.drawer.items];items.splice(i+n,0,...items.splice(i,1))
   change({...form,drawer:{...form.drawer,items}})
 }
 async function act(op){
   if(busy)return
   if(op==='restore'&&!window.confirm('Publish the previous layout to all test installations?'))return
   if(op==='read'&&dirty&&!window.confirm('Discard unsaved changes and reload?'))return
   wait(true);fail('');say('')
   try{
     const next=await api(route,token,{op,expected:base?.rev||0,payload:op==='save'?form:{}})
     setBase(next);setForm(formOf(next))
     if(op!=='save'){undo([]);redo([])}
     say(op==='read'?'': 'Published to the test channel. Online test apps refresh automatically.')
   }catch{fail('Could not confirm the operation. Reload settings or sign in again as the verified owner.')}
   finally{wait(false)}
 }
 useEffect(()=>{let stopped=false
   api(route,token,{op:'read',expected:0,payload:{}}).then(r=>{if(!stopped){setBase(r);setForm(formOf(r))}})
   .catch(()=>{if(!stopped)fail('Settings unavailable. Sign in again as the verified owner or retry.')})
   return ()=>{stopped=true}
 },[token])
 return <section className="ns-pilot" aria-label="App appearance">
  <div className="ns-bar"><div><small>TEST ONLY · BUILD 4138</small><h2>App appearance</h2></div>
   <button type="button" disabled={busy||(!base&&!error)} onClick={()=>act('read')}>Reload settings</button></div>
  {error&&<p role="alert">{error}</p>}
  <p role="status">{note}</p>
  {!base&&!error&&<p>Loading layout…</p>}
  {base&&<fieldset disabled={busy}>
   <div className="ns-status"><strong>Test channel · Revision {base.rev}</strong><p>Build 4138 checks on opening and every minute while active. These labels and notices are public. Keep private details out.</p></div>
   <div className="ns-bar"><label>Drawer heading<input value={form.drawer.title} maxLength={32} onChange={e=>change({...form,drawer:{...form.drawer,title:e.target.value}})}/></label>
   <label>Icon colour<select value={form.drawer.accent} onChange={e=>change({...form,drawer:{...form.drawer,accent:e.target.value}})}><option value="mint">Mint</option><option value="amber">Amber</option><option value="blue">Blue</option></select></label></div>
    <div className="ns-bar"><h3>App drawer</h3><button disabled={!past.length} onClick={()=>{redo([form,...future]);setForm(past.at(-1));undo(past.slice(0,-1));say('')}}>Undo</button>
    <button disabled={!future.length} onClick={()=>{undo([...past,form]);setForm(future[0]);redo(future.slice(1));say('')}}>Redo</button></div>
    <p>Reorder shortcuts or change their visibility. Hiding a tool leaves its data in place.</p>
    {form.drawer.items.map((item,i)=><div className="ns-row" key={item.id}>
     <label>{i+1} · {item.id}<input aria-label={item.id+' name'} value={item.label} maxLength={32} onChange={e=>modify(i,{label:e.target.value})}/></label>
     <select aria-label={item.id+' visibility'} value={item.mode} onChange={e=>modify(i,{mode:e.target.value})}>
      <option value="show">Show</option><option value="disable">Disable</option><option value="hide">Hide</option></select>
     <button aria-label={'Move '+item.id+' up'} disabled={!i} onClick={()=>move(i,-1)}>↑</button>
     <button aria-label={'Move '+item.id+' down'} disabled={i===7} onClick={()=>move(i,1)}>↓</button></div>)}
    {form.drawer.items.some(x=>!textOK(x.label))&&<p role="alert">Use 1–32 letters, numbers or simple punctuation for each label.</p>}
    <h3>Technician’s Hub</h3>
    <div className="ns-bar">{Object.entries({academy:'Fibre & wireless',game:'Packet Merger',scores:'Leaderboard shortcut'}).map(([key,label])=><label key={key}><input type="checkbox" checked={form[key]} onChange={e=>change({...form,[key]:e.target.checked})}/> {label}</label>)}</div>
    <label>Test notice<textarea rows={2} maxLength={160} value={form.banner} onChange={e=>change({...form,banner:e.target.value.replace(/[\r\n\t]/g," ")})} placeholder="Shown in the Technician Hub"/></label>
    <div className="ns-bar"><button className="ns-save" disabled={!dirty||!textOK(form.drawer.title)||form.drawer.items.some(x=>!textOK(x.label))} onClick={()=>act('save')}>Publish test layout</button>
    <button disabled={dirty||!base.canRestore} onClick={()=>act('restore')}>Restore previous layout</button></div>
    <p aria-live="polite">{busy?'Checking…':error||note||(dirty?'Unsaved changes':'')}</p>

  </fieldset>}
 </section>
}
