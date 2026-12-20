'use strict'
const $=id=>document.getElementById(id)
function node(tag,text,cls=''){
  const n=document.createElement(tag)
  n.textContent=text
  n.className=cls
  return n
}
function pair(k,v){
  const row=node('div',k,'pair')
  row.append(node('b',v))
  return row
}
for(const tab of document.querySelectorAll('[data-tab]'))tab.onclick=()=>{
  for(const t of document.querySelectorAll('[data-tab]')){
    $(t.dataset.tab).hidden=t!==tab
    if(t===tab)t.setAttribute('aria-current','page')
    else t.removeAttribute('aria-current')
  }
  scrollTo(0,0)
}
$('help').onclick=$('install').onclick=()=>$('guide').showModal()
$('dismiss').onclick=()=>$('guide').close()
async function setup(){
  const timer=setTimeout(()=>$('cache').textContent='Offline setup pending',12000)
  try{
    await navigator.serviceWorker.register('/iphone/sw.js',{scope:'/iphone/'})
    await navigator.serviceWorker.ready
    $('cache').textContent='Offline ready'
  }catch{$('cache').textContent='Online only'}
  finally{clearTimeout(timer)}
}
setup()
const prefix='netash.iphone.v1.'
const blocked=new Set()
function read(key,valid){
  try{
    const data=JSON.parse(localStorage.getItem(prefix+key)??'[]')
    if(Array.isArray(data)&&data.every(valid))return data
  }catch{}
  blocked.add(key)
  $('alert').textContent='Could not read '+key+'. Saving disabled to protect existing data.'
  return []
}
function write(key,data){
  try{
    if(blocked.has(key))return false
    localStorage.setItem(prefix+key,JSON.stringify(data))
    return true
  }catch{return false}
}
const dated=x=>Number.isSafeInteger(x)&&x>=0&&x<=8640000000000000
let checks=read('checks',x=>dated(x.time)&&Number.isFinite(x.ms))
function historyView(){
  $('history').replaceChildren(...checks.map(x=>pair(new Date(x.time).toLocaleString(),x.ms+' ms'+(x.speed?' · '+x.speed+' Mbps':''))))
  $('clearHistory').hidden=!checks.length
  if(!checks.length)$('history').append(node('p','Completed checks appear here.','fine'))
}
historyView()
$('clearHistory').onclick=()=>{
  if(confirm('Clear recent checks?')&&write('checks',[])){checks=[];historyView()}
}
let active
async function probe(path,video=false){
  const timer=setTimeout(()=>active.controller.abort(),video?18000:8000)
  try{
    const start=performance.now()
    const r=await fetch(path+'?t='+Date.now(),{cache:'no-store',signal:active.controller.signal})
    if(!r.ok)throw Error()
    if(video){
      const bytes=await r.arrayBuffer()
      if(bytes.byteLength<100000||new TextDecoder().decode(bytes.slice(4,8))!=='ftyp')throw Error()
      return (bytes.byteLength*8/Math.max(1,performance.now()-start)/1000).toFixed(1)
    }
    if((await r.text()).trim()!=='NETASH_OK')throw Error()
    return Math.max(1,Math.round(performance.now()-start))
  }finally{clearTimeout(timer)}
}
function reset(){
  for(const k of ['ms','best','worst','down'])$(k).textContent='—'
  $('arc').setAttribute('stroke-dasharray','0 101')
}
$('run').onclick=async()=>{
  if(active){active.cancel=true;active.controller.abort();return}
  active={controller:new AbortController()}
  reset()
  $('run').textContent='Stop'
  $('speed').disabled=true
  try{
    const times=[]
    for(let i=1;i<=4;i++){
      $('state').textContent='Request '+i+' / 4'
      times.push(await probe('/iphone/check.txt'))
      times.sort((a,b)=>a-b)
      $('ms').textContent=Math.round((times[Math.floor(i/2)]+times[Math.floor((i-1)/2)])/2)
      $('arc').setAttribute('stroke-dasharray',i*25+' 101')
      $('best').textContent=times[0]+' ms'
      $('worst').textContent=times[i-1]+' ms'
    }
    const result={time:Date.now(),ms:Number($('ms').textContent)}
    if($('speed').checked){
      $('state').textContent='Downloading…'
      try{result.speed=await probe('/studio-tour.mp4',true);$('down').textContent=result.speed+' Mbps'}
      catch(e){if(active.cancel)throw e;$('down').textContent='Unavailable'}
    }
    checks=[result,...checks].slice(0,12)
    $('state').textContent=write('checks',checks)?'Complete':'Done · unsaved'
    historyView()
  }catch{
    reset()
    $('state').textContent=active.cancel?'Stopped':'Cannot reach NETASH'
  }finally{active=null;$('speed').disabled=false;$('run').textContent='Run check'}
}
function calculate(){
  const m=$('cidr').value.trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/)
  const out=$('results')
  if(!m||m.slice(1).some((v,i)=>Number(v)>(i===4?32:255)||String(Number(v))!==v)){
    out.textContent='Enter a valid IPv4 address and prefix from /0 to /32.'
    return
  }
  const ip=n=>[24,16,8,0].map(b=>(n>>>b)&255).join('.')
  const size=2**(32-Number(m[5]))
  const addr=m.slice(1,5).reduce((a,b)=>256*a+Number(b),0)
  const network=addr-addr%size,end=network+size-1,skip=size>2?1:0
  out.replaceChildren(pair('Network',ip(network)),pair('Mask',ip(2**32-size)),pair('First host',ip(network+skip)),pair('Last host',ip(end-skip)),pair('Broadcast',skip?ip(end):'None'),pair('Usable hosts',(size-2*skip).toLocaleString('en-US')))
}
$('cidr').oninput=calculate
for(const b of $('prefixes').children)b.onclick=()=>{
  $('cidr').value=$('cidr').value.split('/')[0]+b.textContent
  calculate()
}
calculate()
function valid(s){
  return s&&typeof s.name==='string'&&s.name.trim()&&s.name.length<=72&&typeof s.note==='string'&&s.note.length<=1200&&dated(s.time)&&
  ((s.lat===null&&s.lon===null)||(Number.isFinite(s.lat)&&Math.abs(s.lat)<=90&&Number.isFinite(s.lon)&&Math.abs(s.lon)<=180))
}
let sites=read('sites',valid),fix=null,editing=null,session=0
function meters(s){
  if(!fix||s.lat===null)return Infinity
  const rad=Math.PI/180
  const a=Math.sin((s.lat-fix.latitude)*rad/2)**2+Math.cos(s.lat*rad)*Math.cos(fix.latitude*rad)*Math.sin((s.lon-fix.longitude)*rad/2)**2
  return Math.round(12742000*Math.asin(Math.min(1,Math.sqrt(a))))
}
function render(){
  const q=$('search').value.trim().toLowerCase()
  const shown=sites.filter(s=>(s.name+' '+s.note).toLowerCase().includes(q)).sort((a,b)=>meters(a)-meters(b)||b.time-a.time)
  const list=$('list')
  list.replaceChildren()
  $('export').disabled=!sites.length
  if(!shown.length)list.append(node('p',sites.length?'No matching sites.':'Add your first site to start a field log.','fine'))
  for(const s of shown){
    const card=node('article','','site'),row=node('div','','row'),button=node('button','Edit')
    button.onclick=()=>edit(s)
    row.append(button)
    card.append(node('h2',s.name),node('small',new Date(s.time).toLocaleString()),node('p',s.note))
    if(s.lat!==null){
      card.append(node('small',s.lat+', '+s.lon+(fix?' · '+meters(s)+' m away':'')))
      const map=node('a','Apple Maps ↗')
      map.href='https://maps.apple.com/?daddr='+encodeURIComponent(s.lat+','+s.lon)
      map.rel='noreferrer'
      map.target='_blank'
      row.append(map)
    }
    card.append(row)
    list.append(card)
  }
}
render()
$('search').oninput=render
function commit(next){
  if(!write('sites',next))return false
  sites=next
  $('search').value=''
  render()
  return true
}
function edit(s){
  session++
  editing=s
  $('editing').textContent=s?'Edit site':'New site'
  $('delete').hidden=!s
  for(const k of ['name','note','lat','lon'])$(k).value=s?.[k]??''
  $('message').textContent=''
  $('gps').disabled=false
  $('edit').showModal()
}
$('add').onclick=()=>edit(null)
$('cancel').onclick=()=>$('edit').close()
$('delete').onclick=()=>{
  if(editing&&confirm('Delete this site from this device?')){
    if(commit(sites.filter(s=>s!==editing)))$('edit').close()
    else $('message').textContent='Could not delete. Check storage.'
  }
}
function coord(k){
  const value=$(k).value.trim()
  return value===''?null:/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(value)?Number(value):NaN
}
$('form').onsubmit=e=>{
  e.preventDefault()
  const s={name:$('name').value.trim(),note:$('note').value.trim(),lat:coord('lat'),lon:coord('lon'),time:Date.now()}
  if(!valid(s))$('message').textContent='Enter a name and either both coordinates or neither. Latitude ±90, longitude ±180.'
  else if(!commit([s,...sites.filter(x=>x!==editing)]))$('message').textContent='Unable to save. Check storage and browser settings.'
  else $('edit').close()
}
function locate(save){
  const n=session,btn=$(save?'gps':'nearest'),msg=$(save?'message':'loc')
  btn.disabled=true
  msg.textContent='Getting position…'
  function done(p){
    if(save&&session!==n)return
    btn.disabled=false
    if(!p){msg.textContent='No position available. Check permission or enter coordinates manually.';return}
    if(save){
      $('lat').value=p.coords.latitude.toFixed(6)
      $('lon').value=p.coords.longitude.toFixed(6)
      msg.textContent='Estimated accuracy ±'+Math.round(p.coords.accuracy)+' m'
    }else{
      fix=p.coords
      msg.textContent='Straight-line distance from your position at '+new Date().toLocaleTimeString()
      render()
    }
  }
  try{navigator.geolocation.getCurrentPosition(done,()=>done(null),{enableHighAccuracy:true,timeout:15000})}catch{done(null)}
}
$('gps').onclick=()=>locate(true)
$('nearest').onclick=()=>locate(false)
$('export').onclick=()=>{
  const a=node('a','')
  a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'NETASH-sites-1',sites})],{type:'application/json'}))
  a.download='NETASH-sites-'+Date.now()+'.json'
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
$('import').onclick=()=>$('file').click()
$('file').onchange=async()=>{
  const file=$('file').files[0]
  $('file').value=''
  if(!file)return
  try{
    if(file.size>20000000)throw Error()
    const data=JSON.parse(await file.text())
    if(data.format!=='NETASH-sites-1'||!Array.isArray(data.sites)||!data.sites.every(valid))throw Error()
    const clean=({name,note,lat,lon,time})=>({name,note,lat,lon,time})
    const merged=new Map()
    for(const s of [...sites,...data.sites])merged.set(JSON.stringify(clean(s)),clean(s))
    const count=merged.size-sites.length
    if(count&&!commit([...merged.values()]))throw Error()
    $('loc').textContent=count+' new records restored. Existing records kept.'
  }catch{$('loc').textContent='Cannot restore. Check the backup format and free storage.'}
}
addEventListener('storage',e=>{
  if(e.key===prefix+'sites'){
    sites=read('sites',valid)
    if($('edit').open){$('edit').close();$('loc').textContent='Data changed in another window. Reopen the site to edit.'}
    render()
  }
})
