import React, {useEffect,useRef} from 'react'

// A closed tubular surface. Depth-sort the quads once per shape.
function draw(canvas,shape){
 const ctx=canvas.getContext('2d')
 if(!ctx)return
 canvas.width=canvas.height=1100
 const {sin,cos,PI}=Math, tau=2*PI
 function path(t){
   const u=t*2+0.35,r=2.4+0.95*cos(t*3+shape*0.8)
   if(shape===3)return [(2.48+.55*cos(5*t))*cos(t),(2.48+.55*cos(5*t))*sin(t),.96*sin(5*t)]
   if(shape===4)return [2.65*cos(t),2.42*sin(t*3),1.6*sin(t)]
   if(shape===5)return [2.9*cos(t),2.45*sin(t)+.64*cos(3*t),1.52*sin(2*t)]
   return shape===1?[3.1*cos(t),2.35*sin(2*t),1.7*sin(t)]:
     shape===2?[3*cos(t),2.65*sin(t),1.55*sin(3*t)]:[r*cos(u),r*sin(u),1.28*sin(t*3)]
 }
 function norm(v){return v.map(n=>n/Math.hypot(...v))}
 function cross([a,b,c],[d,e,f]){return [b*f-c*e,c*d-a*f,a*e-b*d]}
 function ring(t){
   const p=path(t),v=norm(path(t+.0001).map((n,i)=>n-p[i]))
   const x=norm(cross(v,[0,0,1])),y=cross(v,x)
   return Array.from({length:85},(_,i)=>{
     const a=tau*i/84,rad=(.84+.16*cos(3*t+.7))*(shape===0?1:1.1)
     const [nx,ny,nz]=x.map((n,j)=>n*cos(a)+y[j]*sin(a))
     const z=p[2]+rad*nz,k=121*(1+z*.045)
     const light=Math.max(0,(-nx*.35-ny*.8+nz*.45))
     const glint=Math.pow(Math.max(0,-nx*.22-ny*.56+nz*.8),19)
     const rim=(1-Math.abs(nz))**2
     const hue=184+9*sin(a+2*t)+5*cos(2*t)
     const l=14+light*39+glint*28+rim*26+6*z+6*sin(9*a+3*t)+4*sin(30*a+2*t)
     return [550+(p[0]+rad*nx)*k,550+(p[1]+rad*ny)*k,z,'hsl('+hue+',85%,'+Math.min(95,Math.max(7,l))+'%)']
   })
 }
 let prev=ring(0),faces=[]
 for(let j=1;j<=264;j++){
   const next=ring(j*tau/264)
   for(let i=0;i<84;i++){
     const a=prev[i],b=prev[i+1],c=next[i+1],d=next[i]
     faces.push([a,b,c,d,a[2]+b[2]+c[2]+d[2]])
   }
   prev=next
 }
 ctx.lineWidth=1.5
 ctx.lineJoin='round'
 for(const [a,b,c,d] of faces.sort((a,b)=>a[4]-b[4])){
   ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1]);ctx.lineTo(d[0],d[1]);ctx.closePath()
   ctx.strokeStyle=ctx.fillStyle=a[3];ctx.stroke();ctx.fill()
 }
}
export default function Silk({shape}){return shape===6?<NetashN/>:<Tube shape={shape}/>}
function Tube({shape}){
 const ref=useRef()
 useEffect(()=>{const id=requestAnimationFrame(()=>draw(ref.current,shape));return ()=>cancelAnimationFrame(id)},[shape])
 return <canvas className="ns-silk" ref={ref} aria-hidden="true"/>
}

// Extrude the portfolio mark along a short diagonal. Keep the front face
// identical to NetashMark, with a separate reflective edge on each plane.
function NetashN(){
 const id=React.useId().replace(/:/g,'')
 const corners=[[0,31],[9,5],[15,5],[23,20],[28,5],[36,5],[27,31],[21,31],[13,16],[8,31]]
 const face=corners.map(p=>p.join(',')).join(' ')
 const url=name=>'url(#'+id+name+')'
 return <svg className="ns-silk ns-monogram" viewBox="-7 -5 53 50" aria-hidden="true">
   <defs>
    <linearGradient id={id+'front'} x2="85%" y2="100%">
      {['#f3ffff','#87ffef','#19e1db','#21b7d6','#77ffec'].map((color,i)=><stop key={i} offset={i/4} stopColor={color}/>)}
    </linearGradient>
    <linearGradient id={id+'side'} x2="0%" y2="100%">
     <stop stopColor="#32c3d4"/><stop offset=".52" stopColor="#086b89"/><stop offset="1" stopColor="#033848"/>
    </linearGradient>
    <linearGradient id={id+'base'}><stop stopColor="#075e70"/><stop offset="1" stopColor="#011f35"/></linearGradient>
   </defs>
   <g transform="rotate(-7 18 18)">
    <polygon points={face} transform="translate(3 3.5)" fill="#042f42"/>
    {corners.map(([x,y],i)=>{
     const [u,v]=corners[(i+1)%corners.length]
     if((u-x)*3.5>=(v-y)*3)return null
     return <polygon key={i} points={[[x,y],[u,v],[u+3,v+3.5],[x+3,y+3.5]].join(' ')}
       fill={url(y===v?'base':'side')} stroke="#0c758b" strokeWidth=".065"/>
    })}
    <polygon points={face} fill={url('front')} stroke="#beffff" strokeWidth=".16" strokeLinejoin="round"/>
    <path d="M.55 30.6 9.24 5.32H14.8M23 20.95 28.25 5.3H35.55" fill="none" stroke="#fff" strokeOpacity=".72" strokeWidth=".12"/>
   </g>
 </svg>
}
