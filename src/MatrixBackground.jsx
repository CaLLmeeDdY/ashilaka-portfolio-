import { useEffect, useRef } from 'react';

export default function MatrixBackground(){
  const ref=useRef(null);
  useEffect(()=>startMatrix(ref.current),[]);
  return <canvas ref={ref} className="matrix-background" aria-hidden="true"/>;
}

function startMatrix(canvas){
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let drops=[],timer,inView=false;
  function paint(){
    ctx.fillStyle='rgba(6,11,16,.10)';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.font='14px monospace';
    ctx.fillStyle='#00e5ff';
    drops.forEach((y,i)=>{
      ctx.fillText(Math.random()>.5?'1':'0',i*19,y*19);
      drops[i]=y*19>canvas.height&&Math.random()>.96?0:y+1;
    });
  }
  function sync(){
    clearInterval(timer);
    if(motion.matches){ctx.clearRect(0,0,canvas.width,canvas.height);return;}
    if(inView&&!document.hidden&&canvas.clientWidth)timer=setInterval(paint,85);
  }
  const size=new ResizeObserver(()=>{
    canvas.width=canvas.clientWidth;
    canvas.height=canvas.clientHeight;
    drops=Array.from({length:Math.ceil(canvas.width/19)},()=>Math.random()*-30);
    sync();
  });
  const visible=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;sync();});
  size.observe(canvas);visible.observe(canvas);
  document.addEventListener('visibilitychange',sync);
  motion.addEventListener('change',sync);
  return ()=>{
    clearInterval(timer);size.disconnect();visible.disconnect();
    document.removeEventListener('visibilitychange',sync);
    motion.removeEventListener('change',sync);
  };
}
