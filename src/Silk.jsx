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
export default function Silk({shape}){
 const ref=useRef()
 useEffect(()=>{const id=requestAnimationFrame(()=>draw(ref.current,shape));return ()=>cancelAnimationFrame(id)},[shape])
 return <canvas className="ns-silk" ref={ref} aria-hidden="true"/>
}
