
const el=id=>document.getElementById(id),form=el('calc'),sample=[4,8,18.1,5,.35,4,.5,6,.1,3,-27,3];
const entries=['Split A','Split B','Total splitter loss (dB)','Distance (km)','Fibre (dB/km)','Mated pairs','dB per pair','Splices','dB per splice','Minimum Tx (dBm)','Sensitivity (dBm)','Reserve (dB)'].map((label,i)=>{
let l=document.createElement('label'),n=document.createElement(i<2?'select':'input');l.textContent=label;l.append(n);form.append(l);
if(i<2){for(let v of [1,2,4,8,16,32,64,128])n.add(new Option(v===1?'None':'1 : '+v,v))}else{n.type='number';n.step='any'}
n.oninput=()=>{if(i<2)entries[2].value=entries[0].value*entries[1].value===1?'0':'';update()};return n});
function update(){let v=entries.map(n=>n.value===''?NaN:Number(n.value)),[a,b,s,k,t,c,d,j,e,p,r,m]=v,ideal=10*Math.log10(a*b),loss=s+k*t+c*d+j*e,rx=p-loss,left=rx-r-m;
el('result').textContent='1 : '+a*b+'  ·  Ideal loss '+ideal.toFixed(2)+' dB\n'+(v.some((x,i)=>!Number.isFinite(x)||Math.abs(x)>100000||(i!==9&&i!==10&&x<0)||([5,7].includes(i)&&!Number.isInteger(x)))?'Check inputs and enter actual splitter loss.':s+.005<ideal?'Splitter loss is below ideal. Check your figures.':'Path loss '+loss.toFixed(2)+' dB\nReceive '+rx.toFixed(2)+' dBm\n'+(left<0?'Shortfall ':'Remaining margin ')+Math.abs(left).toFixed(2)+' dB')}
el('reset').onclick=()=>{entries.forEach((n,i)=>n.value=sample[i]);update()};el('reset').click();
el('search').oninput=el('topic').onchange=()=>{let hits=0;for(let d of document.querySelectorAll('main details')){let cat=el('topic').value;d.hidden=!(cat==='All'||d.dataset.cat===cat)||!d.textContent.toLowerCase().includes(el('search').value.trim().toLowerCase());if(!d.hidden)hits++}el('count').textContent=hits+' / 26 LESSONS'}

function refresh(){
 const [r,min,max,a,b]=Array.from({length:5},(_,i)=>{const v=el('r'+i).value.trim().replace('−','-').replace(',','.');return /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(v)?Number(v):NaN})
 el('rx').textContent=![r,min,max].every(Number.isFinite)?'Enter all three readings. / Jaza vipimo vyote.':min>=max?'Check limits / Hakiki mipaka':r<min?'Too weak / Chini — check for bends and repeat.':r>max?'Too strong / Juu — confirm with your provider.':'Within limits / Sawa — now test internet.'
 el('loss').textContent=![a,b].every(Number.isFinite)?'Enter both readings / Jaza vipimo vyote':a<b?'Check reading order / Hakiki vipimo':(a-b).toFixed(2)+' dB • Compare with the approved loss limit.'
 const rows=Array.from({length:6},(_,i)=>el('c'+i))
 el('report').textContent=(rows.some(n=>n.selectedIndex===2)?'Follow up / Fuatilia':rows.every(n=>n.selectedIndex===1)?'All six confirmed / Imekamilika':'Still checking / Bado')+'\n'+rows.map(n=>n.parentElement.firstChild.textContent.split(' /')[0]+' '+n.value).join('\n')
 el('copy').textContent='Copy / Nakili'
}
document.querySelectorAll('form').forEach(f=>f.onsubmit=e=>e.preventDefault())
document.querySelectorAll('section input[id],section select[id]').forEach(n=>n.oninput=refresh)
el('copy').onclick=async()=>{try{await navigator.clipboard.writeText(el('report').textContent);el('copy').textContent='Copied / Imenakiliwa'}catch{el('copy').textContent='Select the summary above and copy it manually.'}}
refresh()