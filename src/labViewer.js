const equipment = [
  ['Router','Dual-band router','Routes traffic between the local network and the internet. The blue WAN port connects to the upstream modem or ONT.', 'WAN + 4 LAN','NAT · DHCP'],
  ['Switch','8-port PoE switch','Connects wired devices and delivers power to compatible cameras and access points over the same Ethernet cable.', '8 × RJ45','VLAN · PoE'],
  ['CCTV camera','IP bullet camera','Sends video to a network recorder. Infrared emitters around the lens illuminate the scene in low light.', 'Infrared','IP video · PoE'],
  ['Access point','Wireless access point','Extends a wired network over Wi-Fi. Ceiling placement helps distribute coverage across the room.', 'Ceiling mount','Wi-Fi · PoE']
];

// Interleaved triangle buffer, in local device coordinates. +Z faces the user.
function buildModel(index) {
  const data = [];
  const graphite = 0x353f4e, metal = 0x96a6b3, black = 0x0b1019, white = 0xe4ebef, aqua = 0x18e7ff;
  function quad(a,b,c,d,color,glow) {
    const rgb = [color>>16,(color>>8)&255,color&255].map(x=>x/255);
    for (const v of [a,b,c,a,c,d]) data.push(...v,...rgb,glow);
  }
  function box(x,y,z,w,h,d,color,r=0,glow=0) {
    const size=[w/2,h/2,d/2];
    r=Math.min(r,...size);
    const axis=s=>r?[-s,-s+r*.5,-s+r,s-r,s-r*.5,s]:[-s,s];
    for(let k=0;k<3;k++) for(const side of [-1,1]) {
      const i=(k+1)%3,j=(k+2)%3;
      const grid=axis(size[i]).map(a=>axis(size[j]).map(b=>{
        const p=[0,0,0]; p[k]=side*size[k];p[i]=a;p[j]=b;
        const core=p.map((v,t)=>Math.sign(v)*Math.min(Math.abs(v),size[t]-r));
        const n=p.map((v,t)=>r?v-core[t]:t===k?side:0);
        const length=Math.hypot(...n);
        return [...core.map((v,t)=>v+r*n[t]/length+[x,y,z][t]),...n.map(v=>v/length)];
      }));
      for(let a=1;a<grid.length;a++) for(let b=1;b<grid[a].length;b++)
        quad(grid[a-1][b-1],grid[a][b-1],grid[a][b],grid[a-1][b],color,glow);
    }
  }
  function disc(x,y,z,r,d,color,glow=0,vertical=false,back=r) {
    const count=r>20?80:24;
    function point(i,f,cap) {
      const a=i*Math.PI*2/count,c=Math.cos(a),s=Math.sin(a),rad=cap===2?0:f?r:back;
      const u=c*rad,v=s*rad,t=(f-.5)*d;
      const nx=cap?0:c,ny=cap?0:s,nz=cap?2*f-1:(back-r)/d;
      return vertical?[x+u,y+t,z-v,nx,nz,-ny]:[x+u,y+v,z+t,nx,ny,nz];
    }
    for(let i=0;i<count;i++){
      quad(point(i,0),point(i+1,0),point(i+1,1),point(i,1),color,glow);
      for(const f of [0,1]) quad(point(i,f,2),point(i,f,1),point(i+1,f,1),point(i+1,f,2),color,glow);
    }
  }
  // Face printing in device coordinates, drawn as thin vector strokes.
  const letters={
    N:'06004640',E:'40000646 0323',T:'0040 2026',
    A:'060111314146 0343',S:'400003434606',H:'0006 4046 0343',P:'0600404303',
    O:'103041453616050110',W:'0006264640',R:'0600404303 2346',I:'0040 2026 0646',
    L:'000646',X:'0046 4006',D:'06002042442606',C:'40000646',G:'400006464323',
    V:'002640',F:'060040 0333','-':'0343','+':'0343 2125',
    0:'0040460600',1:'022026 0646',2:'004043030646',3:'00404606 1343',4:'000343 4046',
    5:'400003434606',6:'400006464303',7:'004016',8:'0040460600 0343',9:'4340000343 434606'
  };
  function print(str,x,y,z,h,col=0xc2ccd0,plane='front'){
    const k=h/6;
    const coord=(u,v)=>plane==='top'?[x+u,y,z-v,0,1,0]:plane==='side'?[x,y+v,z-u,1,0,0]:[x+u,y+v,z,0,0,1];
    [...str].forEach((letter,i)=>{
      const left=(i-(str.length-1)/2)*6.7-2;
      for(const line of (letters[letter]||'').split(' ')){
        for(let j=2;j<line.length;j+=2){
          const a=left+Number(line[j-2]),b=3-Number(line[j-1]),c=left+Number(line[j]),d=3-Number(line[j+1]);
          const len=Math.hypot(c-a,d-b);
          if(!len)continue;
          const dx=(c-a)*.48/len,dy=(d-b)*.48/len;
          const pt=(p,q)=>coord(p*k,q*k);
          quad(pt(a-dx-dy,b-dy+dx),pt(a-dx+dy,b-dy-dx),pt(c+dx+dy,d+dy-dx),pt(c+dx-dy,d+dy+dx),col,.18);
        }
      }
    });
  }
  function screw(x,y,z,r=1.6,top=false){
    disc(x,y,z,r,.5,0x151b20,0,top);
    disc(x,y+(top?.25:0),z+(top?0:.25),r*.83,.4,metal,2,top);
    for(const [w,h] of [[.35,r],[r,.35]])
      box(x,y+(top?.46:0),z+(top?0:.46),w,top?.1:h,top?h:.1,black);
  }
  function port(x,y,z,wan=false) {
    const edge=wan?0x167efc:0xaab2bc;
    box(x,y,z,21.8,17.8,1.5,0x070a10);
    const rail=(a,b,w,h)=>box(x+a,y+b,z+1.5,w,h,3,edge,.26,wan?.35:2);
    rail(0,7.7,21,1.6); rail(0,-7.7,21,1.6);
    for(const s of [-1,1]){
      rail(s*9.7,0,1.6,15);
      box(x+s*6.45,y-5.44,z+1.6,5.1,3.6,2.5,0x25282c);
      box(x+s*6.45,y-5.44,z+2.9,3.6,1.45,.36,s<0?0x63ff98:0xffc441,0,.93);
      for(const t of [-1,1])box(x+s*9.7,y+t*3.6,z+3,.6,2.8,.1,0x42494f);
    }
    for(let i=0;i<8;i++){
      const px=x+(i-3.5)*1.88;
      box(px,y+4.8,z+1,.8,4.1,.3,0xc08d41,0,2);
      box(px,y+6,z+1.5,.86,1.2,1,0xffd786);
    }
  }
  if(index<2){
    const router=index===0,y=router?-38:0,z=router?60:52;
    box(0,y,0,238,34,2*z,router?0x22262d:0x303943,router?6:1.6);
    box(0,y+11,0,238.5,1.5,2*z+.4,black,.7);
    box(0,y+15,0,240,7,2*z+1,router?0x343940:0x4d565e,router?3.4:1.2,router?3:4);
    box(0,y-15,0,232,5,2*z-4,black,2);
    for(const s of [-1,1]){
      for(let i=0;i<27;i++)box(119*s,y-1,-39+i*3,.35,13,1.65,0x070b11);
      for(const f of [-1,1]){
        disc(s*96,y-18,f*36,7,4,black,0,true);
        if(!router)screw(110*s,y+18.6,f*43,1.8,true);
      }
      if(router){
        const x=s*98;
        for(const [t,r,d,c] of [[19,10,3,black],[22,8,5,graphite],[26,7,3,metal],[31,7.2,7,black]])
          disc(x,y+t,-46,r,d,c,0,true);
        box(x,y+80,-46,15,99,9,0x323846,4);
        box(x,y+80,-41.45,8,89,.34,0x222633,.15);
        for(let j=0;j<4;j++)box(x,y+47+2*j,-41.25,7,.7,.2,graphite);
        disc(x,y+34,-41,3,1,0x14191e);
        screw(x,y+34,-40.4);
      }
    }
    if(router){
      print('NETASH',0,y+18.65,0,8,0x9ba2a4,'top');
      box(-78,y-1,z,55,9,1,black,.5);
      for(let i=0;i<6;i++)disc(-98+i*8,y-1,z+.6,1.15,.4,i===5?0x335051:aqua,.87);
      print('AX  2400',-78,y+7,z+.1,3.5);
    }else{
      print('NETASH',-94,y+4,z+.1,3.55);
      print('POE+',-94,y-4,z+.1,3,0xf5bb55);
      disc(-93,y-10,z,1.25,1,0x66f599,.9);
      print('NETASH',0,y+18.6,1,9,0x828d94,'top');
    }
    for(let i=0;i<(router?5:8);i++){
      const x=(router?-19:-69)+i*23+((router?i>=1:i>=4)?5:0);
      port(x,y-3,z,router&&i===0);
      print(router&&i===0?'WAN':String(router?i:i+1),x,y+8,z+.14,3.1);
    }
    for(const s of [-1,1])screw(s*109,y-2,z+.15);
    disc(-97,y-3,-z,6,3,black);
    disc(-97,y-3,-z-1,3,2,metal,2);
    box(80,y-2,-z,18,12,3,black,1);
    box(80,y-2,-z-1.5,12,9,1,0x454650,.45);
    const rear=data.length;
    print('DC   12V',97,y+7,z+.12,3.1);
    print('POWER',-80,y+7,z+.12,3.1);
    print('RESET',56,y+7,z+.12,3.1);
    disc(56,y-3,z+.2,2,.6,black);
    for(let j=0;j<21;j++)box(j*3-30,y-2,z+.1,1.5,12,.3,black);
    for(let j=rear;j<data.length;j+=10)for(const k of [0,2,3,5])data[j+k]*=-1;
    box(0,y-17.6,0,71,.4,34,0xc3c6c9);
    for(let j=0;j<35;j++)box(-27+1.5*j,y-17.85,0,j%3?.5:1,.2,12,black);
  }else if(index===2){
    disc(0,-68,-49,37,3,black,0,true);
    disc(0,-63,-49,38,9,white,0,true,39);
    for(let i=0;i<4;i++)screw(22*Math.sign(Math.cos(i*1.57+.78)),-58,-49+22*Math.sign(Math.sin(i*1.57+.78)),2,true);
    disc(0,-51,-49,15,16,white,0,true,19);
    disc(0,-43,-49,14,4,graphite,2,true);
    disc(0,-35,-49,12,15,white,0,true);
    disc(0,14,-64,43,10,white,0,false,38);
    const rear=data.length;
    for(let j=0;j<4;j++)screw(22*Math.sign(Math.cos(j*1.57+.78)),14+22*Math.sign(Math.sin(j*1.57+.78)),69,2);
    box(0,14,69,38,21,.7,0xaab4be,.3);
    print('NETASH',0,18,69.52,4,black);
    for(let j=0;j<22;j++)box(j*1.3-14,10,69.5,j%3?.4:.9,5,.3,black);
    for(let j=rear;j<data.length;j+=10)for(const k of [0,2,3,5])data[j+k]*=-1;
    disc(0,14,-8,43,103,0xdbe1e6,7);
    print('NETASH',43.1,14,-7,6,0x4c5968,'side');
    for(const [z,r,d,c,m] of [[-55,43.4,1.6,graphite,0],[38,43.4,2,black,0],[43,44,8,metal,2],[48,44,3,black,0],[51,44.5,5,white,0],[54,42,3,0x24292f,2],[56,40,2,0x0a0d13,5]]){
      disc(0,14,z,r,d,c,m);
    }
    for(let j=0;j<22;j++){
      const a=j*Math.PI/11,x=Math.cos(a)*32,y=14+Math.sin(a)*32;
      disc(x,y,57.4,2.85,.9,0x5c5457,2);
      disc(x,y,58,2.35,.5,0x25171a,5);
      disc(x,y,58.35,1,.3,0x953a35,.26);
      disc(x-.78,y+.83,58.6,.42,.15,white,.75);
    }
    for(let j=0;j<10;j++)disc(0,14,57.7+j*.68,25-j*.94,1,j%2?0x25292e:0x0b1014,2);
    disc(0,14,64.4,15,.6,0x0f2033,6);
    // Rolled sun shield above the optics.
    function hood(i,f,r) {
      const a=.24+2.66*i/64,c=Math.cos(a),s=Math.sin(a);
      return [r*c,14+r*s,f?58+18*s:-51,c,s,0];
    }
    for(let i=0;i<64;i++){
      for(const r of [45.5,47.5])quad(hood(i,0,r),hood(i+1,0,r),hood(i+1,1,r),hood(i,1,r),r>46?white:metal,0);
      for(const f of [0,1])quad(hood(i,f,45.5),hood(i,f,47.5),hood(i+1,f,47.5),hood(i+1,f,45.5),white,0);
    }
    for(const i of [0,64])quad(hood(i,0,45.5),hood(i,0,47.5),hood(i,1,47.5),hood(i,1,45.5),white,0);
  } else {
    disc(0,0,-10,76,12,metal);
    disc(0,0,-4,85,6,white);
    disc(0,0,0,84,3,graphite);
    disc(0,0,4,85,6,white);
    const shell=(i,j)=>{
      const a=i*Math.PI/48,b=j*Math.PI/48;
      const r=85*Math.sin(b),c=Math.cos(a),s=Math.sin(a);
      return [r*c,r*s,7+12*Math.cos(b),12*Math.sin(b)*c,12*Math.sin(b)*s,85*Math.cos(b)];
    };
    for(let i=0;i<96;i++) for(let j=0;j<24;j++)
      quad(shell(i,j),shell(i+1,j),shell(i+1,j+1),shell(i,j+1),white,8);
    disc(0,0,19,25,1,0x0f899d);
    disc(0,0,20,24,1,aqua,.9);
    disc(0,0,21,22.5,1,white);
    print('NETASH',0,0,21.6,3.65,0x75818d);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      const off=data.length;
      screw(62*Math.cos(a),62*Math.sin(a),16);
      for(let j=off+2;j<data.length;j+=10){data[j]*=-1;data[j+3]*=-1;}
    }
    box(0,-35,-16,38,29,2,black,2);
    const offset=data.length;
    port(0,-35,17);
    for(let i=offset+2;i<data.length;i+=10){data[i]*=-1;data[i+3]*=-1;}
    for(let i=0;i<20;i++)box((i-9.5)*4,34,-16,2,19,1,black);
  }
  // Draw the studio backdrop last, behind opaque geometry.
  const point=(x,y)=>[x,y,0,0,0,1];
  quad(point(-1,-1),point(1,-1),point(1,1),point(-1,1),index+10,10);
  return new Float32Array(data);
}

function renderer(canvas) {
  const gl=canvas.getContext('webgl',{antialias:true,alpha:true});
  if(!gl) return null;
  const program=gl.createProgram();
  function shader(type,source){
    const part=gl.createShader(type);
    gl.shaderSource(part,source);
    gl.compileShader(part);
    gl.attachShader(program,part);
    gl.deleteShader(part);
  }
  shader(gl.VERTEX_SHADER,`
    attribute vec3 pos,normal,color;
    attribute float glow;
    uniform vec2 angle,scale;
    varying vec3 n,base,p,vp;
    varying float light;
    vec3 rotate(vec3 p){
      vec2 c=cos(angle),s=sin(angle);
      p.xz=mat2(c.x,-s.x,s.x,c.x)*p.xz;
      p.yz=mat2(c.y,s.y,-s.y,c.y)*p.yz;
      return p;
    }
    void main(){
      vec3 v=rotate(pos);
      gl_Position=vec4(v.xy*scale,-v.z/500.,1.-v.z/850.);
      if(glow>9.5)gl_Position=vec4(pos.xy,.998,1.);
      p=pos;vp=v;n=rotate(normal); base=color; light=glow;
    }`);
  shader(gl.FRAGMENT_SHADER,`
    precision highp float;
    varying vec3 n,base,p,vp;
    varying float light;
    float noise(vec3 t){
      vec3 q=fract(t*vec3(.1031,.103,.0973));
      q+=dot(q,q.yxz+33.33);
      return fract((q.x+q.y)*q.z)-.5;
    }
    float strip(float x,float center,float w){
      float t=(x-center)/w;
      return exp(-t*t);
    }
    void main(){
      if(light>9.5){
        float device=floor(base.b*255.+.5)-10.;
        vec2 uv=p.xy;
        float shine=exp(-1.44*dot(uv+vec2(.35,-.39),uv+vec2(.35,-.39)));
        vec3 bg=mix(vec3(.042,.061,.084),vec3(.25,.326,.39),shine);
        bg+=vec3(.08,.093,.11)*strip(uv.y,-.5,.47);
        float size=device<1.5?.61:.32;
        float level=device<.5?-.6:device<1.5?-.34:device<2.5?-.57:-.76;
        float skew=device<1.5?.28:0.;
        float shade=strip(uv.x,.03,size)*strip(uv.y+skew*uv.x,level,.11);
        bg*=1.-.79*shade;
        gl_FragColor=vec4(bg+noise(vec3(gl_FragCoord.xy,2.))*.008,1.);
        return;
      }
      vec3 N=normalize(n),V=normalize(vec3(0.,0.,850.)-vp);
      vec3 R=reflect(-V,N);
      float grain=noise(floor(p*4.));
      float facing=max(dot(N,V),0.);
      float f=pow(1.-clamp(facing,0.,1.),4.);
      float key=max(dot(N,normalize(vec3(-.6,.85,.55))),0.);
      float fill=max(dot(N,normalize(vec3(.88,.16,.33))),0.);
      float edge=max(dot(N,normalize(vec3(.85,.62,-.6))),0.);
      float x=R.x+.32*R.y;
      float soft=strip(x,-.56,.4)*smoothstep(-.7,.4,R.y);
      float bar=strip(x,.66,.14)+.44*strip(x,-.78,.09)+.28*strip(R.y,.52,.07);
      float brushed=noise(floor(p*vec3(.06,6.,7.)));
      float steel=light>1.5&&light<2.5?1.:0.;
      float coat=light>3.5&&light<4.5?1.:0.;
      vec3 keyTint=vec3(1.,.985,.945);
      vec3 rim=vec3(.47,.79,1.);
      float fall=clamp(.93-.0019*vp.x+.001*vp.y,.55,1.28);
      vec3 rgb=base*(vec3(.35,.38,.42)+keyTint*key*.66+rim*fill*.39)*fall;
      rgb+=keyTint*soft*(.105+.24*steel)+rim*bar*(.05+.29*steel+.12*f);
      rgb+=rim*(pow(edge,5.)*.48+f*.12);
      rgb+=vec3(.72,.87,1.)*.12*strip(R.x+.4*R.y,-.16,.18)*max(N.y,0.);
      if(p.z>40. && light<.1 && base.b<.3)rgb*=.85;
      rgb+=(grain*.031+brushed*(.08*steel+coat*.039));
      if(light>2.5&&light<4.5){
        if(light<3.5){
          if(p.y> -20. && abs(p.z)>11. && abs(p.z)<49. && abs(p.x)<86.){
            float u=abs(fract((p.x+sign(p.x)*abs(p.z)*.39)/3.6)-.5);
            rgb*=.12+.88*smoothstep(.15,.28,u);
            rgb+=strip(u,.29,.05)*.075;
          }
          rgb*=1.-.64*exp(-length(vec2(abs(p.x)-98.,p.z+46.))*.084);
        }else if(abs(p.z)>26.&&abs(p.z)<43.&&abs(p.x)<94.){
          vec2 uv=p.xz/3.6;
          uv.x+=mod(floor(uv.y),2.)*.5;
          float r=length(fract(uv)-.5);
          rgb*=.13+.87*smoothstep(.25,.39,r);
        }
      }
      if(light>4.5&&light<6.5){
        vec2 uv=(p.xy-vec2(0.,14.))/15.;
        float r=length(uv);
        vec2 reflection=uv+.46*R.xy;
        if(light>5.5){
          rgb=vec3(.018,.035,.057)+vec3(.13,.28,.38)*strip(r,.76,.25);
          rgb+=vec3(.1,.19,.22)*strip(r,.65,.023)+vec3(.07,.12,.17)*strip(r,.91,.02);
          rgb*=.24+.76*smoothstep(.35,.41,r);
          rgb+=vec3(.24,.14,.42)*strip(length(reflection+vec2(-.18,.16)),.5,.065);
          rgb+=vec3(.24,.75,.86)*strip(length(reflection-vec2(.48,-.39)),.06,.078);
          rgb+=vec3(.5,.76,1.)*strip(reflection.x+.38*reflection.y,-.37,.24)*strip(reflection.y,.28,.12);
          rgb+=vec3(.95)*strip(length(reflection-vec2(-.4,.32)),.025,.043);
          rgb*=1.-smoothstep(.9,1.02,r);
        }else rgb+=vec3(.06,.09,.12)*smoothstep(.4,.55,uv.y+.54*uv.x+R.x*.4);
      }
      if(light>6.5&&light<7.5)rgb*=1.-.33*smoothstep(.19,.72,(p.y-14.)/43.);
      if(light>7.5){
        float radius=length(p.xy);
        rgb*=1.-.12*smoothstep(65.,85.,radius);
        rgb+=vec3(-.24,.14,.22)*exp(-abs(radius-25.)*.25);
      }
      if(light<1.1)rgb=mix(rgb,base*1.22,light);
      gl_FragColor=vec4(rgb,1.);
    }
`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) {gl.deleteProgram(program);return null;}
  gl.useProgram(program);
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  ['pos','normal','color','glow'].forEach((key,i)=>{
    const loc=gl.getAttribLocation(program,key);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc,i===3?1:3,gl.FLOAT,false,40,12*i);
  });
  const angle=gl.getUniformLocation(program,'angle'),scale=gl.getUniformLocation(program,'scale');
  gl.enable(gl.DEPTH_TEST);
  let current=-1, count;
  return {
    draw(index,yaw,pitch,zoom){
      const ratio=Math.min(window.devicePixelRatio||1,2);
      const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio);
      if(!w||!h)return;
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      if(index!==current){
        const data=buildModel(index);
        gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
        count=data.length/10;current=index;
      }
      const size=Math.min(w/[325,312,234,222][index],h/[255,240,221,218][index])*zoom;
      gl.viewport(0,0,w,h);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(angle,yaw*Math.PI/180,pitch*Math.PI/180);
      gl.uniform2f(scale,2*size/w,2*size/h);
      gl.drawArrays(gl.TRIANGLES,0,count);
    },
    dispose(){gl.deleteBuffer(buffer);gl.deleteProgram(program);}
  };
}

export function mountLab(root,items) {
  root.innerHTML=`<p class="eyebrow">02 / Hardware Lab</p>
    <h2>Explore the hardware<span>.</span></h2>
    <div class="nx-launch"><div class="nx-select" role="group" aria-label="Hardware">${equipment.map(([name])=>'<button type="button">'+name+'</button>').join('')}</div>
    <div class="nx-layout">
      <div class="nx-studio">
        <div class="nx-tag"></div><canvas tabindex="0" aria-label="Arrow keys rotate, plus and minus zoom, Home resets."></canvas>
      </div>
      <div class="nx-notes" aria-live="polite"><span></span><h3></h3><p></p><div><small></small><small></small></div></div>
    </div></div>`;
  const get=s=>root.querySelector(s);
  const canvas=get('canvas'),tabs=[...root.querySelectorAll('.nx-select button')];
  let engine,frame=0,active=0,yaw,pitch,zoom,lastTap;
  const fingers=new Map();
  function request(){
    if(!frame&&engine)frame=requestAnimationFrame(()=>{
      frame=0;engine?.draw(active,yaw,pitch,zoom);
    });
  }
  function reset(){yaw=[-28,-23,-38,-32][active];pitch=[20,22,12,23][active];zoom=1;lastTap=null;fingers.clear();request();}
  function select(i){
    active=i;reset();
    const [,title,copy,a,b]=(items||equipment)[i];
    tabs.forEach((t,j)=>t.setAttribute('aria-pressed',String(i===j)));
    get('.nx-notes span').textContent='0'+(i+1)+'  /  04';
    get('.nx-notes h3').textContent=title;
    get('.nx-notes p').textContent=copy;
    get('small').textContent=a;get('small:last-child').textContent=b;
    canvas.setAttribute('aria-label',title+'. Arrow keys rotate, plus and minus zoom, Home resets.');
  }
  function start(){
    engine=renderer(canvas);
    get('.nx-tag').textContent=engine?'Drag to rotate · Pinch or scroll to zoom · Double-tap to reset':'3D preview unavailable on this browser';
    canvas.hidden=!engine;
    get('.nx-studio').classList.toggle('nx-off',!engine);
    request();
  }
  canvas.onwebglcontextlost=e=>{e.preventDefault();engine=null;get('.nx-tag').textContent='3D preview paused';};
  canvas.onwebglcontextrestored=start;
  tabs.forEach((t,i)=>t.onclick=()=>select(i));
  const adjust=(dx,dy)=>{
    yaw=(yaw+dx)%360;pitch=Math.max(-85,Math.min(85,pitch+dy));
    request();
  };
  const setZoom=value=>{
    zoom=Math.max(.65,Math.min(1.6,value));
    request();
  };
  canvas.onkeydown=e=>{
    const handlers={ArrowLeft:()=>adjust(-20,0),ArrowRight:()=>adjust(20,0),
      ArrowUp:()=>adjust(0,10),ArrowDown:()=>adjust(0,-10),Home:reset,
      '+':()=>setZoom(zoom+.1),'=':()=>setZoom(zoom+.1),'-':()=>setZoom(zoom-.1)};
    if(Object.hasOwn(handlers,e.key)){e.preventDefault();handlers[e.key]();}
  };
  canvas.onwheel=e=>{
    if(e.ctrlKey||e.metaKey||!e.deltaY)return;
    const next=zoom*Math.exp(-e.deltaY*(e.deltaMode===0 ? .0015 : .04));
    if((next>zoom&&zoom>=1.6)||(next<zoom&&zoom<=.65))return;
    e.preventDefault();
    setZoom(next);
  };
  function span(){
    const [a,b]=fingers.values();
    return Math.max(8,Math.hypot(a.x-b.x,a.y-b.y));
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0||fingers.size>=2)return;
    canvas.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY,start:e.timeStamp,distance:0});
    if(fingers.size===2){
      lastTap=null;
      for(const finger of fingers.values())finger.distance=Infinity;
    }
  };
  canvas.onpointermove=e=>{
    const f=fingers.get(e.pointerId);
    if(!f)return;
    const previous=fingers.size===2?span():0;
    const dx=e.clientX-f.x,dy=e.clientY-f.y;
    f.x=e.clientX;f.y=e.clientY;f.distance+=Math.hypot(dx,dy);
    if(previous)setZoom(zoom*span()/previous);
    else if(f.distance>4)adjust(dx*.55,-dy*.45);
  };
  canvas.onpointerup=e=>{
    const f=fingers.get(e.pointerId);
    if(!f)return;
    fingers.delete(e.pointerId);
    if(f.distance>8||e.timeStamp-f.start>300){lastTap=null;return;}
    if(lastTap&&e.timeStamp-lastTap.time<340&&Math.hypot(f.x-lastTap.x,f.y-lastTap.y)<28){
      reset();
    }else lastTap={time:e.timeStamp,x:f.x,y:f.y};
  };
  canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if(fingers.delete(e.pointerId))lastTap=null;
  };
  select(0);
  const resize=new ResizeObserver(request);resize.observe(canvas);
  const visible=new IntersectionObserver(entries=>{
    if(entries.some(e=>e.isIntersecting)){visible.disconnect();start();}
  },{rootMargin:'240px'});
  visible.observe(root);
  return ()=>{visible.disconnect();resize.disconnect();cancelAnimationFrame(frame);engine?.dispose();root.replaceChildren();};
}

