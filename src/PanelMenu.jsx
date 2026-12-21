import { useRef, useEffect, useState } from "react";
import {
  FiGrid,
  FiSend,
  FiUser,
  FiLayers,
  FiMail,
  FiList,
  FiSmartphone,
  FiImage,
  FiSliders,
  FiSearch,
  FiCreditCard,
  FiUsers,
  FiGlobe,
  FiClock,
  FiX,
  FiChevronLeft,
  FiChevronRight,
  FiCheck,
} from "react-icons/fi";
import "./panels.css";

const sections = [
  [
    "Site content",
    {
      Profile: FiUser,
      Blocks: FiLayers,
      Sections: FiList,
      Contact: FiMail,
      "App & gallery": FiSmartphone,
      Media: FiImage,
    },
  ],
  ["Design & discovery", { Appearance: FiSliders, Search: FiSearch }],
  [
    "Manage & publish",
    {
      Payments: FiCreditCard,
      Clients: FiUsers,
      Hosting: FiGlobe,
      "M-Pesa": FiSend,
      History: FiClock,
    },
  ],
];
const labelFor = (key) => (key === "Payments" ? "Site payments" : key);
const hints = {
  Profile:"name portrait about biography", Blocks:"content text", Sections:"order services",
  Contact:"phone email whatsapp", Media:"photos images", Search:"seo description",
  Appearance:"theme colors colours font background", Clients:"invite access",
  Hosting:"publish domain dns owner setup", History:"undo restore versions",
  Payments:"shop checkout", "M-Pesa":"mpesa paystack billing invoice"
};
function PanelLinks({tab,items,choose}) {
  const [query, setQuery] = useState("");
  const terms = query.trim().toLowerCase().split(/\s+/);
  const groups = sections.map(([title,icons])=>[title,Object.entries(icons).filter(([key])=>
    items.includes(key) && terms.every(term=>
      (labelFor(key)+" "+(hints[key]||"")).toLowerCase().includes(term)))]);
  const first = groups.find(([,links])=>links.length)?.[1][0]?.[0];
  function go(key) {
    setQuery("");
    choose(key);
  }
  return <>
    <div className="panel-find">
      <FiSearch aria-hidden="true"/>
      <input type="search" placeholder="Find a panel" aria-label="Find a panel"
        value={query} onChange={e=>setQuery(e.target.value)}
        onKeyDown={e=>{
          if(e.key==="Enter" && !e.nativeEvent.isComposing) {
            e.preventDefault();
            if(first) go(first);
          }
        }}/>
    </div>
    {!first && <p role="status">No panels found. <button onClick={()=>setQuery("")}>Clear search</button></p>}
    {groups.map(([name, links])=>links.length ? (
      <div className="panel-category" key={name}>
        <h2>{name}</h2>
        <div>
          {links.map(([key,Icon])=>
            <button type="button" key={key} aria-current={key===tab?"true":undefined} onClick={()=>go(key)}>
              <Icon aria-hidden="true"/>{labelFor(key)}{key===tab&&<FiCheck aria-hidden="true"/>}
            </button>)}
        </div>
      </div>
    ):null)}
  </>;
}
export function PanelRail({items,tab,openPanel}) {
  const rail = useRef(null);
  useEffect(()=>{
    const el=rail.current?.querySelector('[aria-current="true"]');
    if(el?.offsetParent) el.scrollIntoView({block:"nearest"});
  },[tab]);
  return <nav className="studio-rail" aria-label="Project sections" ref={rail}>
    <PanelLinks items={items} tab={tab} choose={openPanel}/>
  </nav>;
}
export default function PanelMenu({ tab, items, openPanel }) {
  const dialog = useRef(null);
  const [session, reset] = useState(0);
  const groups = sections.map(([name, icons]) => [
    name,
    Object.entries(icons).filter(([key]) => items.includes(key)),
  ]);
  const order = groups.flatMap(([, links]) => links.map(([key]) => key));
  const i = order.indexOf(tab);
  function go(key) {
    dialog.current.close();
    openPanel(key);
  }
  return (
    <nav className="panel-picker" aria-label="Editor panels">
      <button
        type="button"
        className="all-panels"
        aria-haspopup="dialog"
        onClick={() => {
          dialog.current.showModal();
          dialog.current.querySelector('[aria-current="true"]')?.focus();
        }}
      >
        <FiGrid /> All panels
      </button>
      <button
        type="button"
        className="host-shortcut"
        aria-current={tab === "Hosting"}
        onClick={() => go("Hosting")}
      >
        <FiGlobe /> Hosting
      </button>
      <button
        type="button"
        className="pay-shortcut"
        aria-current={tab === "M-Pesa"}
        onClick={() => go("M-Pesa")}
      >
        M-Pesa
      </button>
      {[-1, 1].map((n) => {
        const next = order[i + n],
          label =
            (n === 1 ? "Next" : "Previous") +
            " panel" +
            (next ? " · " + labelFor(next) : "");
        return (
          <button
            type="button"
            key={n}
            disabled={!next}
            aria-label={label}
            title={label}
            onClick={() => go(next)}
          >
            {n === 1 ? <FiChevronRight /> : <FiChevronLeft />}
          </button>
        );
      })}
      <dialog
        ref={dialog}
        onClose={()=>reset(v=>v+1)}
        aria-label="All editor panels"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="panel-sheet">
          <div className="panel-title">
            <strong>All panels</strong>
            <button
              aria-label="Close panels"
              onClick={() => dialog.current.close()}
            >
              <FiX />
            </button>
          </div>
          <PanelLinks key={session} items={items} tab={tab} choose={go}/>
        </div>
      </dialog>
    </nav>
  );
}
