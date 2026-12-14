import React, {useState} from 'react';
export default function TechnicianAvatar(){
 const [failed,setFailed]=useState(false);
 const [open,setOpen]=useState(false);
 if(failed)return null;
 return <aside className="netash-sidekick" aria-label="NETASH technician guide">
 <style>{`
 .netash-sidekick{position:fixed;left:0;bottom:0;width:clamp(220px,calc((100vw - 1120px)/2),400px);z-index:3;text-align:center;pointer-events:none}
 .netash-sidekick button{pointer-events:auto;background:none;border:0;padding:0;display:block;width:100%;position:relative}
 .netash-sidekick img{display:block;width:100%;height:auto;aspect-ratio:0.82;object-fit:cover;animation:netashFloat 6s ease-in-out infinite;filter:drop-shadow(0 0 14px #00bcd433);transition:filter .3s}
 .netash-sidekick button:hover img,.netash-sidekick button:focus-visible img{filter:drop-shadow(0 0 24px #00dfff88)}
 .netash-sidekick .guide{pointer-events:auto;background:var(--panel);color:var(--text);border-radius:12px;padding:14px;margin:0 12px 10px;box-shadow:0 8px 30px #0003;font-size:.85rem}
 .netash-sidekick .guide a{display:block;padding:7px;color:var(--accent)}
 .netash-sidekick .hint{display:block;font-size:11px;color:var(--muted);padding:4px;background:var(--bg);border-radius:8px;margin:0 12px 8px}
 @keyframes netashFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
 @media(max-width:1519px){.netash-sidekick{width:76px;left:8px;bottom:8px}.netash-sidekick img{aspect-ratio:1;object-fit:cover;border-radius:50%;background:var(--panel)}.netash-sidekick .guide{position:absolute;left:0;bottom:100%;width:210px}.netash-sidekick .hint{font-size:10px}}
 @media(max-width:760px){.netash-sidekick{width:52px;left:8px;bottom:8px}.netash-sidekick .hint{display:none}.netash-sidekick .guide{margin-left:0}}
 @media(prefers-reduced-motion:reduce){.netash-sidekick img{animation:none}}
 `}</style>
 {open&&<div className="guide" id="netash-guide"><strong>Explore NETASH</strong><a href="#expertise" onClick={()=>setOpen(false)}>Expertise & consultancy</a><a href="#projects" onClick={()=>setOpen(false)}>NETASH_OS & downloads</a><a href="#equipment" onClick={()=>setOpen(false)}>Interactive equipment</a><a href="#contact" onClick={()=>setOpen(false)}>Get in touch</a></div>}
 <button type="button" aria-label={open?'Close technician guide':'Open technician guide'} aria-expanded={open} onClick={()=>setOpen(!open)}><img src="/technician-avatar.png" alt="" onError={()=>setFailed(true)}/><span className="hint">{open?'Close guide':'Explore with NETASH'}</span></button>
 </aside>;
}
