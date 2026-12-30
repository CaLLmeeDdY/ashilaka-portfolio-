import {useEffect,useState} from 'react'
import {api} from './store.js'
import './samsung-pilot.css'

const route='/rest/v1/rpc/studio_samsung4136'
const formOf=({drawer,banner,game,scores,academy})=>({drawer,banner,game,scores,academy})
const textOK=s=>s.trim()&&/^[a-zA-Z0-9 &.,()_+/-]{1,32}$/.test(s)
const when=t=>t?new Date(t).toLocaleString():'Waiting for first sync'

export default function SamsungPilot({token}){
 const [base,setBase]=useState(null),[form,setForm]=useState(null),[busy,wait]=useState(false)
 const [code,type]=useState(''),[note,say]=useState(''),[error,fail]=useState('')
 const [past,undo]=useState([]),[future,redo]=useState([])
 const dirty=!!base&&JSON.stringify(form)!==JSON.stringify(formOf(base))
 const fingerprint=code.replace(/[\s-]/g,'').toUpperCase()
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
   if(op==='unlink'&&!window.confirm('Stop syncing this phone and reset the pilot settings? The installed app and its local data stay on the phone.'))return
   if(op==='read'&&dirty&&!window.confirm('Discard unsaved changes and reload?'))return
   wait(true);fail('');say('')
   try{
     const next=await api(route,token,{op,expected:base?.rev||0,payload:op==='pair'?{code:fingerprint}:op==='save'?form:{}})
     setBase(next);setForm(formOf(next));type('')
     if(op!=='save'){undo([]);redo([])}
     say(({pair:'Paired. Tap Sync now on your Samsung.',unlink:'Disconnected. Changes stop at the next sync.',save:'Saved. Open the phone drawer and tap Sync Studio controls.'})[op]||'')
   }catch{fail('Could not confirm the operation. Refresh pilot status or sign in again as the verified owner.')}
   finally{wait(false)}
 }
 useEffect(()=>{let stopped=false
   api(route,token,{op:'read',expected:0,payload:{}}).then(r=>{if(!stopped){setBase(r);setForm(formOf(r))}})
   .catch(()=>{if(!stopped)fail('Pilot unavailable. Sign in again as the verified owner or retry.')})
   return ()=>{stopped=true}
 },[token])
 return <section className="ns-pilot" aria-label="Samsung pilot">
  <div className="ns-bar"><div><small>PRIVATE · BUILD 4136</small><h2>Samsung pilot</h2></div>
   <button type="button" disabled={busy||(!base&&!error)} onClick={()=>act('read')}>Refresh pilot status</button></div>
  {error&&<p role="alert">{error}</p>}
  <p role="status">{note}</p>
  {!base&&!error&&<p>Checking pairing…</p>}
  {base&&<fieldset disabled={busy}>
   {!base.paired?<><p>In NETASH STAGE 4136, open the drawer and select <strong>Pair with Studio</strong>. Only this test installation will receive changes. Pairing expires after seven days.</p>
    <div className="ns-bar"><label>Phone pairing code<input autoComplete="off" spellCheck={false} value={code} maxLength={34} onChange={e=>type(e.target.value)} placeholder="Paste code from the phone"/></label>
    <button className="ns-save" disabled={!/^[0-9A-F]{24}$/.test(fingerprint)} onClick={()=>act('pair')}>Pair phone</button></div></>:
   <><div className="ns-status"><strong>Phone · {base.suffix}</strong> · Studio revision {base.rev} · {base.applied===base.rev?'Phone synced':base.applied?'Phone at revision '+base.applied:'Awaiting sync'}
    <p>Last contact · {when(base.seen)}<br/>Expires · {when(base.expires)}</p></div>
    <div className="ns-bar"><h3>App drawer</h3><button disabled={!past.length} onClick={()=>{redo([form,...future]);setForm(past.at(-1));undo(past.slice(0,-1));say('')}}>Undo</button>
    <button disabled={!future.length} onClick={()=>{undo([...past,form]);setForm(future[0]);redo(future.slice(1));say('')}}>Redo</button></div>
    <p>Change shortcuts on the paired phone. Hiding a tool leaves its data in place.</p>
    {form.drawer.items.map((item,i)=><div className="ns-row" key={item.id}>
     <label>{i+1} · {item.id}<input aria-label={item.id+' name'} value={item.label} maxLength={32} onChange={e=>modify(i,{label:e.target.value})}/></label>
     <select aria-label={item.id+' visibility'} value={item.mode} onChange={e=>modify(i,{mode:e.target.value})}>
      <option value="show">Show</option><option value="disable">Disable</option><option value="hide">Hide</option></select>
     <button aria-label={'Move '+item.id+' up'} disabled={!i} onClick={()=>move(i,-1)}>↑</button>
     <button aria-label={'Move '+item.id+' down'} disabled={i===7} onClick={()=>move(i,1)}>↓</button></div>)}
    {form.drawer.items.some(x=>!textOK(x.label))&&<p role="alert">Use 1–32 letters, numbers or simple punctuation for each label.</p>}
    <h3>Technician’s Hub</h3>
    <div className="ns-bar">{Object.entries({academy:'Fibre & wireless',game:'Packet Merger',scores:'Leaderboard shortcut'}).map(([key,label])=><label key={key}><input type="checkbox" checked={form[key]} onChange={e=>change({...form,[key]:e.target.checked})}/> {label}</label>)}</div>
    <label>Test notice<textarea rows={2} maxLength={160} value={form.banner} onChange={e=>change({...form,banner:e.target.value})} placeholder="Shown in the paired phone’s Hub"/></label>
    <div className="ns-bar"><button className="ns-save" disabled={!dirty||form.drawer.items.some(x=>!textOK(x.label))} onClick={()=>act('save')}>Save to paired phone</button>
    <button onClick={()=>act('unlink')}>Disconnect phone</button></div>
    <p aria-live="polite">{busy?'Checking…':error||note||(dirty?'Unsaved changes':'')}</p>
   </>}
  </fieldset>}
 </section>
}
