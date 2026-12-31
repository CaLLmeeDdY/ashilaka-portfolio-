import {useEffect,useState} from 'react'
import {api} from './store.js'
import './app-layout.css'

const route='/rest/v1/rpc/studio_layout4142'
const formOf=({drawer,banner,game,scores,academy})=>({drawer,banner,game,scores,academy})
const textOK=s=>s.trim()&&/^[a-zA-Z0-9 &.,()_+/-]{1,32}$/.test(s)

export default function PilotLayout({token}){
 const [base,setBase]=useState(null),[form,setForm]=useState(null),[busy,wait]=useState(false)
 const [note,say]=useState(''),[error,fail]=useState('')
 const dirty=!!base&&JSON.stringify(form)!==JSON.stringify(formOf(base))
 function change(next){setForm(next);say('')}
 function mode(index,value){
   change({...form,drawer:{...form.drawer,items:form.drawer.items.map((item,i)=>i===index?{...item,mode:value}:item)}})
 }
 async function act(op){
   if(busy)return
   if(op==='restore'&&!window.confirm('Restore the last settings on build 4142?'))return
   if(op==='read'&&dirty&&!window.confirm('Discard unsaved changes and reload?'))return
   wait(true);fail('');say('')
   try{
     const next=await api(route,token,{op,expected:base?.rev||0,payload:op==='save'?form:{}})
     setBase(next);setForm(formOf(next))

     say(op==='read'?'': 'Saved. Reopen build 4142 or wait about a minute while online.')
   }catch{fail('Could not confirm the operation. Reload settings or sign in again as the verified owner.')}
   finally{wait(false)}
 }
 useEffect(()=>{let stopped=false
   api(route,token,{op:'read',expected:0,payload:{}}).then(r=>{if(!stopped){setBase(r);setForm(formOf(r))}})
   .catch(()=>{if(!stopped)fail('Settings unavailable. Sign in again as the verified owner or retry.')})
   return ()=>{stopped=true}
 },[token])
 return <section className="ns-pilot" aria-label="Pilot settings">
  <div className="ns-bar"><p>Saved changes apply to everyone using build 4142. Notices are public.</p>
   <button type="button" disabled={busy} onClick={()=>act('read')}>Reload settings</button></div>
  {error&&<p role="alert">{error}</p>}
  {!base&&!error&&<p>Loading settings…</p>}
  {base&&<fieldset disabled={busy}>
   <label>Technician Hub notice<textarea rows={2} maxLength={160} value={form.banner} onChange={e=>change({...form,banner:e.target.value.replace(/[\u0000-\u001f\u007f]/g,' ')})} placeholder="Leave blank for no notice"/></label>
   <div className="ns-bar">{Object.entries({academy:'Fibre & wireless',game:'Packet Merger',scores:'Leaderboard'}).map(([key,label])=><label key={key}><input type="checkbox" checked={form[key]} onChange={e=>change({...form,[key]:e.target.checked})}/> {label}</label>)}</div>
   <details><summary>Menu shortcuts</summary>
    <div className="ns-bar"><label>Menu title<input value={form.drawer.title} maxLength={32} onChange={e=>change({...form,drawer:{...form.drawer,title:e.target.value}})}/></label>
    <label>Icon colour<select value={form.drawer.accent} onChange={e=>change({...form,drawer:{...form.drawer,accent:e.target.value}})}><option value="mint">Original colours</option><option value="amber">Amber</option><option value="blue">Blue</option></select></label></div>
    {!textOK(form.drawer.title)&&<p role="alert">Use 1–32 letters, numbers or simple punctuation.</p>}
    {form.drawer.items.map((item,i)=><div className="ns-row" key={item.id}><label htmlFor={'pilot4142-'+item.id}>{item.label}</label>
      <select id={'pilot4142-'+item.id} value={item.mode} onChange={e=>mode(i,e.target.value)}>
       <option value="show">Show</option><option value="disable">Disable</option><option value="hide">Hide</option>
      </select></div>)}
   </details>
   <div className="ns-bar"><button type="button" className="ns-save" disabled={!dirty||!textOK(form.drawer.title)} onClick={()=>act('save')}>Save settings</button>
    <button type="button" disabled={dirty||!base.canRestore} onClick={()=>act('restore')}>Restore previous</button></div>
   <p role="status">{busy?'Saving…':note||(dirty?'Unsaved changes':'')}</p>
  </fieldset>}
 </section>
}
