'use strict'
const bridge=window.webkit?.messageHandlers?.netash
const native=!!bridge
const callNative=(action,value='')=>bridge.postMessage({action,value})
if(native){
  $('install').hidden=true
  $('cache').textContent='NETASH_OS · iOS'
  $('guide').querySelectorAll('p')[1].hidden=true
  $('guide').querySelector('p').textContent='Ping uses HTTPS timing. Speed uses about 1.7 MB including a generated upload. Field Sites saves records in this app on this iPhone.'
  $('guide').querySelectorAll('p')[2].hidden=true
}
const toolsList=[
 ['check','▦','Dashboard','#00d2ff'],['past','◴','Diagnostic History','#ffc448'],['sites','⌖','Field Sites','#52dfb5'],['web','◎','Web Subsystem','#8797ff'],['subnet','▤','Subnet Calculator','#ff8050'],['reference','◫','Cheatcode 101','#39cdb1'],['packet','▦','Packet Merger','#ff71ae'],['profile','♙','Profile','#cf86ff'],['settings','⚙','Settings','#99a4af']
]
let page='check'
function go(key){
  $('drawer').close()
  if(native&&['sites','subnet'].includes(key)){callNative(key);return}
  page=key
  for(const section of document.querySelectorAll('main section'))section.hidden=section.id!==key
  $('back').hidden=key==='check'
  if(page==='check')paint()
  scrollTo(0,0)
}
for(const [key,icon,title,color] of toolsList){
  const button=node('button',title)
  button.prepend(node('span',icon))
  button.style.setProperty('--c',color)
  button.dataset.tab=key
  $('links').append(button)
}
for(const item of document.querySelectorAll('[data-tab]'))item.onclick=()=>go(item.dataset.tab)
$('browse').onclick=()=>{
  try{
    const url=new URL($('address').value.trim())
    if(url.protocol!=='https:'||url.username||url.password)throw Error()
    if(native)callNative('open',url.href)
    else window.open(url.href,'_blank','noopener,noreferrer')
  }catch{$('webmessage').textContent='Enter a valid HTTPS address without login details.'}
}
const motion=matchMedia('(prefers-reduced-motion: reduce)')
let prefs={}
try{prefs=JSON.parse(localStorage.getItem(prefix+'prefs'))||{}}catch{}
$('nickname').value=prefs.nickname??'NETASH_OS'
$('scale').value=prefs.scale??11
$('animate').checked=prefs.animate!==false
$('theme').value=prefs.theme==='light'?'light':'dark'
function apply(){
  $('alias').textContent=$('nickname').value.trim()||'NETASH_OS'
  document.documentElement.style.setProperty('--term',$('scale').value+'px')
  document.documentElement.classList.toggle('light',$('theme').value==='light')
}
apply()
$('settings').oninput=()=>{
  apply()
  $('saved').textContent=write('prefs',{nickname:$('nickname').value,scale:$('scale').value,animate:$('animate').checked,theme:$('theme').value})?'Saved on device':'Could not save settings'
}
function surface(id){
  const el=$(id),w=el.clientWidth,h=el.clientHeight,d=Math.min(3,window.devicePixelRatio||1)
  el.width=w*d;el.height=h*d
  const ctx=el.getContext('2d')
  ctx.scale(d,d)
  return [ctx,w,h]
}
let timer
function matrix(){
  clearTimeout(timer)
  if(!$('drawer').open||document.hidden)return
  const [c,w,h]=surface('rain'),t=performance.now()/1000
  c.font='14px monospace'
  for(let i=0;i<w/14;i++){
    const y=(t*(35+(i*137%71))+i*91)%(h+95)
    for(let j=0;j<6;j++){
      c.fillStyle=j?'rgba(0,210,255,'+(1-j*.15)+')':'#fff'
      c.fillText('01ABCDEF01'[(i*17+j*3+Math.floor(t*4))%10],i*14,y-j*14)
    }
  }
  if(!motion.matches&&$('animate').checked)timer=setTimeout(matrix,65)
}
$('menu').onclick=()=>{
  for(const b of $('links').children)b.classList.toggle('selected',b.dataset.tab===page)
  $('drawer').showModal()
  matrix()
}
$('close').onclick=()=>$('drawer').close()
$('drawer').onclick=e=>{if(e.clientX>$('drawer').offsetWidth)$('drawer').close()}
$('drawer').onclose=()=>clearTimeout(timer)
let start
document.addEventListener('touchstart',e=>start=e.touches[0],{passive:true})
document.addEventListener('touchend',e=>{
  if(!start)return
  const end=e.changedTouches[0],dx=end.clientX-start.clientX
  if(Math.abs(end.clientY-start.clientY)<55){
    if(page!=='packet'&&start.clientX<34&&dx>74&&!document.querySelector('dialog[open]'))$('menu').click()
    if(dx< -72)$('drawer').close()
  }
},{passive:true})
let samples=[],rates=[0,0],active=null
const css=k=>getComputedStyle(document.documentElement).getPropertyValue('--'+k)
function gauge(index){
  const [c,w,h]=surface(index?'upload':'download'),v=rates[index],color=css(index?'purple':'mint')
  const a=Math.PI*.8,span=Math.PI*1.4,r=Math.min(w*.46,h*.57),limit=Math.max(100,Math.ceil(v/100)*100)
  c.translate(w/2,h*.61)
  const line=(angle,from,to,width,ink)=>{
    c.beginPath();c.moveTo(Math.cos(angle)*from,Math.sin(angle)*from);c.lineTo(Math.cos(angle)*to,Math.sin(angle)*to)
    c.lineWidth=width;c.strokeStyle=ink;c.stroke()
  }
  for(const [part,ink] of [[1,'#36404a'],[v/limit,color]]){
    c.beginPath();c.arc(0,0,r,a,a+span*part);c.lineWidth=3;c.strokeStyle=ink;c.stroke()
  }
  c.fillStyle=css('dim');c.textAlign='center';c.font='9px monospace'
  for(let i=0;i<=20;i++){
    const angle=a+span*i/20
    line(angle,r-2,r-(i%5?5:8),1,css('dim'))
    if(i%5===0&&i!==20)c.fillText(String(i*limit/20),Math.cos(angle)*(r-18),Math.sin(angle)*(r-18)+3)
  }
  line(a+span*v/limit,0,r-10,2,color)
  c.beginPath();c.arc(0,0,2.8,0,2*Math.PI);c.fillStyle=color;c.fill()
  $(index?'up':'down').replaceChildren(v.toFixed(1),node('small','Mbps'))
}
function graph(){
  const [c,w,h]=surface('chart'),max=Math.max(1,...samples)*1.3
  if(!samples.length)return
  const grad=c.createLinearGradient(0,0,0,h)
  grad.addColorStop(0,'#00eaff70');grad.addColorStop(1,'#00eaff00')
  c.beginPath()
  const points=samples.slice(-30)
  points.forEach((v,i)=>c.lineTo(6+i*(w-12)/Math.max(1,points.length-1),h-6-(h-12)*v/max))
  c.strokeStyle=css('mint');c.lineWidth=2;c.stroke()
  if(points.length>1){c.lineTo(w-6,h);c.lineTo(6,h);c.closePath();c.fillStyle=grad;c.fill()}
}
function paint(){
  if(page!=='check')return
  gauge(0);gauge(1);graph()
}
addEventListener('resize',paint)
function status(){
  $('online').textContent=navigator.onLine?'◉ [ SYSTEM ONLINE ]':'◉ [ OFFLINE ]'
}
addEventListener('online',status);addEventListener('offline',status);status()
function log(s){
  const el=$('console')
  el.textContent=(el.textContent+s+'\n').split('\n').slice(-100).join('\n')
  el.scrollTop=el.scrollHeight
}
function reset(){
  rates=[0,0];samples=[]
  for(const id of ['best','worst','jitter','loss','last','ms'])$(id).textContent='—'
  $('state').textContent='Ready for diagnostics_'
  $('console').textContent=''
  paint()
}
reset()
$('clear').onclick=()=>$('console').textContent=''
$('share').onclick=async()=>{
  const text='NETASH_OS · HTTPS · netash.co.ke\n'+$('console').textContent
  try{
    if(native)await callNative('share',text)
    else if(navigator.share)await navigator.share({text})
    else{await navigator.clipboard.writeText(text);log('Copied to clipboard')}
  }catch(e){if(e.name!=='AbortError')log('Select terminal text to copy.')}
}
async function request(kind){
  if(native)return await callNative(kind)
  const ctrl=new AbortController()
  if(kind!=='info')active.ctrl=ctrl
  const timeout=setTimeout(()=>ctrl.abort(),kind==='ping'||kind==='info'?6000:18000)
  try{
    const path=kind==='ping'?'/iphone/check.txt':kind==='download'?'/studio-tour.mp4':'/api/iphone'
    const opts={cache:'no-store',signal:ctrl.signal,credentials:'omit'}
    if(kind==='upload')Object.assign(opts,{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:new Uint8Array(262144)})
    const t=performance.now(),r=await fetch(path+'?t='+Date.now(),opts)
    if(!r.ok)throw Error()
    if(kind==='info')return await r.json()
    const bytes=await r.arrayBuffer(),ms=Math.max(1,performance.now()-t)
    if(kind==='download'){
      if(bytes.byteLength<100000||new TextDecoder().decode(bytes.slice(4,8))!=='ftyp')throw Error()
      return bytes.byteLength*8/ms/1000
    }
    if(new TextDecoder().decode(bytes).trim()!=='NETASH_OK')throw Error()
    return kind==='ping'?Math.round(ms):262144*8/ms/1000
  }finally{clearTimeout(timeout)}
}
async function info(){
  try{
    const result=await request('info')
    $('ip').textContent=result.ip||'Unavailable'
    if(result.net)$('net').textContent=result.net
    if(result.local){$('net').textContent+=' · '+result.local}
  }catch{$('ip').textContent='Unavailable'}
}
$('refresh').onclick=()=>{if(!active){reset();info()}}
function stop(){
  if(!active)return
  active.cancel=true;active.ctrl?.abort()
  if(native)callNative('stop')
}
document.addEventListener('visibilitychange',()=>{matrix();if(document.hidden)stop();else status()})
window.addEventListener('pagehide',stop)
function reading(ms){
  samples.push(ms)
  $('last').textContent=ms+' ms'
  $('best').textContent=Math.min(...samples)+' ms'
  $('worst').textContent=Math.max(...samples)+' ms'
  const sorted=[...samples].sort((a,b)=>a-b),n=samples.length
  const med=Math.round((sorted[Math.floor(n/2)]+sorted[Math.floor((n-1)/2)])/2)
  $('ms').textContent=med+' ms · median'
  if(n>1)$('jitter').textContent=(samples.slice(1).reduce((s,x,i)=>s+Math.abs(x-samples[i]),0)/(n-1)).toFixed(1)+' ms'
  graph()
  return med
}
const keys=['run','watch','speed','single']
async function run(key){
  if(active){stop();return}
  const btn=$(key),title=btn.textContent,total={run:4,watch:60,speed:4,single:1}[key]
  reset()
  active={cancel:false}
  btn.textContent='Stop';btn.classList.add('running')
  for(const k of keys)$(k).disabled=k!==key
  $('refresh').disabled=true
  const result={time:Date.now()}
  let failed=0
  try{
    for(let i=1;i<=total&&!active.cancel;i++){
      $('state').textContent='HTTPS Ping_ ['+i+'/'+total+']'
      try{
        const ms=await request('ping')
        if(active.cancel)break
        result.ms=reading(ms)
        log('HTTPS  netash.co.ke  seq='+i+'  '+ms+' ms')
      }catch{if(active.cancel)break;failed++;log('Request '+i+' failed')}
      $('loss').textContent=failed+' / '+i
      if(failed>=3&&!samples.length)break
      if(i<total)await new Promise(resolve=>setTimeout(resolve,key==='watch'?900:170))
    }
    if(key==='speed'&&samples.length){
      for(const [i,kind] of ['download','upload'].entries()){
        if(active.cancel)break
        $('state').textContent='Testing '+kind+'_'
        try{
          const v=await request(kind)
          if(active.cancel)break
          result[i?'up':'speed']=v.toFixed(1)
          rates[i]=v;gauge(i);log(kind+'  '+v.toFixed(1)+' Mbps')
        }catch{if(!active.cancel)log(kind+' unavailable')}
      }
    }
    let message=active.cancel?'Stopped':!samples.length?'Cannot reach NETASH':key==='speed'&&(!result.up||!result.speed)?'Partial speed test':'Complete'
    if(samples.length){
      checks=[result,...checks].slice(0,50)
      if(!write('checks',checks))message+=' · unsaved'
      historyView()
    }
    $('state').textContent=message
  }finally{
    btn.textContent=title;btn.classList.remove('running')
    for(const k of keys)$(k).disabled=false
    $('refresh').disabled=false;active=null
  }
}
for(const k of keys)$(k).onclick=()=>run(k)
if(native){info();document.getElementById('portfolio').onclick=e=>{e.preventDefault();callNative('open','https://netash.co.ke/')}}
let game
try{game=JSON.parse(localStorage.getItem(prefix+'packet'))}catch{}
function spawn(){
  const free=game.grid.map((n,i)=>n?-1:i).filter(i=>i>=0)
  if(free.length)game.grid[free[Math.floor(Math.random()*free.length)]]=Math.random()<.9?2:4
}
function newGame(){
  game={score:0,best:game?.best||0,grid:Array(16).fill(0)}
  spawn();spawn()
}
function board(){
  $('points').textContent='Score '+game.score+' · Best '+game.best
  $('board').replaceChildren(...game.grid.map(n=>{
    const tile=node('div',n||'')
    if(n){tile.style.background='hsl('+(160+Math.log2(n)*15)+' 55% 36%)';tile.style.color='white'}
    return tile
  }))
  const over=game.grid.every((n,i,g)=>n&&n!==g[i+4]&&(i%4===3||n!==g[i+1]))
  $('instructions').textContent=over?'No more moves. Start a new game.':'Swipe to combine equal packets.'
  write('packet',game)
}
function move(d){
  const prev=game.grid.slice()
  for(let i=0;i<4;i++){
    const ids=[0,1,2,3].map(j=>d===0||d===3?4*i+j:4*j+i)
    if(d>1)ids.reverse()
    const row=ids.map(k=>prev[k]).filter(Boolean),out=[]
    for(let j=0;j<row.length;j++){
      let v=row[j]
      if(row[j+1]===v){v*=2;game.score+=v;j++}
      out.push(v)
    }
    ids.forEach((k,j)=>game.grid[k]=out[j]||0)
  }
  if(prev.some((x,i)=>game.grid[i]!==x)){game.best=Math.max(game.best,game.score);spawn();board()}
}
if(!Array.isArray(game?.grid)||game.grid.length!==16)newGame()
board()
$('restart').onclick=()=>{if(confirm('Restart Packet Merger?')){newGame();board()}}
Array.from($('moves').children).forEach((b,i)=>b.onclick=()=>move(i))
let press
$('board').onpointerdown=e=>{press=e;$('board').setPointerCapture(e.pointerId)}
$('board').onpointerup=e=>{
  if(!press)return
  const dx=e.clientX-press.clientX,dy=e.clientY-press.clientY
  press=null
  if(Math.max(Math.abs(dx),Math.abs(dy))>20)move(Math.abs(dx)>Math.abs(dy)?dx>0?3:0:dy>0?2:1)
}
addEventListener('keydown',e=>{
  const i=['ArrowLeft','ArrowUp','ArrowDown','ArrowRight'].indexOf(e.key)
  if(i>=0&&page==='packet'&&!$('drawer').open){e.preventDefault();move(i)}
})
