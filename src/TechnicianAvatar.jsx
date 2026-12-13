import React, {useState} from 'react';
export default function TechnicianAvatar(){
 const [failed,setFailed]=useState(false);
 if(failed)return null;
 return <figure className="netash-technician" style={{margin:'24px auto 0',textAlign:'center',maxWidth:300}}>
 <style>{`@keyframes netashFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}.netash-technician img{animation:netashFloat 5s ease-in-out infinite;filter:drop-shadow(0 12px 18px #00bcd433)}@media(prefers-reduced-motion:reduce){.netash-technician img{animation:none}}`}</style>
 <img src="/technician-avatar.png" alt="NETASH illustrated network technician mascot" loading="lazy" onError={()=>setFailed(true)} style={{width:'100%',maxHeight:320,objectFit:'contain'}}/>
 <figcaption style={{fontSize:12,opacity:.75}}>NETASH · Technician mascot</figcaption>
 </figure>;
}
