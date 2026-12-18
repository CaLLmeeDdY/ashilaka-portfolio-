import { useEffect, useRef } from 'react';

export default function MatrixBackground({settings}){
  const ref=useRef(null);
  useEffect(()=>startMatrix(ref.current,settings),[settings]);
  return <canvas ref={ref} className="matrix-background" aria-hidden="true"/>;
}

function startMatrix(canvas,settings){
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let timer,width,height,columns=[];
  const spacing=Number(settings.density)||19;
  const bit=()=>Math.random()<.5?'0':'1';
  function paint(advance){
    ctx.clearRect(0,0,width,height);
    for(const rain of columns){
      if(advance){
        rain.row+=rain.speed*settings.speed;
        if(Math.floor(rain.row)!==rain.last){
          rain.bits.pop();
          rain.bits.unshift(bit());
          rain.last=Math.floor(rain.row);
        }
        if(rain.row>height/spacing+rain.bits.length)rain.row=-Math.random()*5;
      }
      const row=Math.floor(rain.row);
      for(let j=0;j<rain.bits.length;j++){
        const y=(row-j)*spacing;
        if(y<0||y>height+spacing)continue;
        ctx.fillStyle=j===0?'#baffff':settings.rain;
        ctx.globalAlpha=rain.intensity*(1-j/rain.bits.length)**1.65;
        ctx.fillText(rain.bits[j],rain.x,y);
      }
    }
  }
  function sync(){
    clearInterval(timer);
    if(document.hidden||!width||!height)return;
    paint(false);
    if(!motion.matches)timer=setInterval(()=>paint(true),80);
  }
  function resize(){
    width=canvas.clientWidth;
    height=canvas.clientHeight;
    const ratio=Math.min(window.devicePixelRatio||1,1.5);
    canvas.width=Math.round(width*ratio);
    canvas.height=Math.round(height*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.font='500 15px monospace';
    columns=Array.from({length:Math.ceil(width/spacing)},(_,i)=>{
      const bits=Array.from({length:14+Math.floor(Math.random()*18)},bit);
      const row=Math.random()*(height/spacing+bits.length*.65);
      return {bits,row,last:Math.floor(row),x:i*spacing+4,
        speed:.36+Math.random()*.6,intensity:.55+Math.random()*.45};
    });
    sync();
  }
  const size=new ResizeObserver(resize);
  size.observe(canvas);
  resize();
  document.addEventListener('visibilitychange',sync);
  motion.addEventListener('change',sync);
  return ()=>{
    clearInterval(timer);size.disconnect();
    document.removeEventListener('visibilitychange',sync);
    motion.removeEventListener('change',sync);
  };
}

