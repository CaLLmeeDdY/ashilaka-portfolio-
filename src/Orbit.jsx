import { useEffect, useRef } from "react";

// A twisted torus drawn as transverse filaments. Only the login uses this scene.
export default function Orbit({ client, still }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current, ctx = el.getContext("2d");
    if (!ctx) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const tau = 2 * Math.PI;
    let w, h, timer, time = 0, x = 0, y = 0, tx = 0, ty = 0;
    function frame() {
      clearTimeout(timer);
      if (!w || !h || document.hidden) return;
      const fixed = still || motion.matches;
      if (fixed) { time = x = y = 0; }
      else { x += (tx - x) * .08; y += (ty - y) * .08; }
      const r = Math.min(w, h) * .31;
      ctx.clearRect(0,0,w,h);
      ctx.save();
      ctx.translate(w/2 + (x*.06-.06)*r,h/2 + (y*.06-.04)*r);
      ctx.scale(r,r);
      const hue = client ? 261 : 167;
      ctx.lineWidth = .8/r;
      for(let i=0;i<230;i++) {
        const u = tau*i/230;
        const twist = 3*u + time*.44;
        const radius = .92 + .075*Math.sin(twist);
        const a = Math.cos(u), b = Math.sin(u);
        const tilt = .48 + .16*y + .09*Math.sin(time*.38);
        const side = -.36 + x*.2;
        const H = hue + (client ? -1 : 1)*(22 + 27*Math.sin(u + time*.25));
        const bright = Math.pow(.5+.5*Math.cos(twist+1), 4);
        ctx.strokeStyle = 'hsla('+H+',100%,'+(57+bright*34)+'%,'+(.31+bright*.53)+')';
        ctx.beginPath();
        for (let j=0;j<=72;j++) {
          const v = tau*j/72;
          const tube = .29 + .082*Math.cos(2*v+twist) + .04*Math.sin(twist);
          const d = radius + tube*Math.cos(v);
          const z = tube*Math.sin(v) + .2*Math.cos(twist);
          const px = d*a, py = d*b*Math.cos(tilt)-z*Math.sin(tilt);
          const p = 3.8/(3.8 - d*b*Math.sin(tilt) - z*Math.cos(tilt));
          ctx.lineTo((px*Math.cos(side)-py*Math.sin(side))*p,(px*Math.sin(side)+py*Math.cos(side))*p);
        }
        ctx.stroke();
      }
      ctx.restore();
      if (!fixed) {time += .036; timer=setTimeout(frame,36);}
    }
    function move(e) {
      tx = e.clientX/innerWidth - .5;
      ty = e.clientY/innerHeight - .5;
    }
    const resize = new ResizeObserver(()=>{
      w = el.clientWidth; h = el.clientHeight;
      const scale = Math.min(devicePixelRatio,2);
      el.width = w*scale; el.height = h*scale;
      ctx.setTransform(scale,0,0,scale,0,0);
      frame();
    });
    resize.observe(el);
    window.addEventListener("pointermove",move);
    document.addEventListener("visibilitychange",frame);
    motion.addEventListener("change",frame);
    return ()=>{
      clearTimeout(timer);
      resize.disconnect();
      window.removeEventListener("pointermove",move);
      document.removeEventListener("visibilitychange",frame);
      motion.removeEventListener("change",frame);
    };
  }, [client,still]);
  return <canvas aria-hidden="true" ref={ref} className="sky"/>;
}
