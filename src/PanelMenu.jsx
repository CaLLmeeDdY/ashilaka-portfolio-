import { useRef, useEffect } from "react";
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
export function PanelRail({ items, tab, openPanel }) {
  const rail = useRef(null);
  useEffect(() => {
    const el = rail.current?.querySelector('[aria-current="true"]');
    if (el && el.offsetParent) el.scrollIntoView({ block: "nearest" });
  }, [tab]);
  return (
    <nav className="studio-rail" aria-label="Project sections" ref={rail}>
      {sections.map(([title, icons]) => {
        const links = Object.entries(icons).filter(([key]) =>
          items.includes(key),
        );
        return links.length ? (
          <div key={title}>
            <h2>{title}</h2>
            {links.map(([key, Icon]) => (
              <button
                type="button"
                key={key}
                aria-current={key === tab ? "true" : undefined}
                onClick={() => openPanel(key)}
              >
                <Icon aria-hidden="true" />
                {labelFor(key)}
              </button>
            ))}
          </div>
        ) : null;
      })}
    </nav>
  );
}
export default function PanelMenu({ tab, items, openPanel }) {
  const dialog = useRef(null);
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
          {groups.map(([name, links]) =>
            links.length ? (
              <div className="panel-category" key={name}>
                <h2>{name}</h2>
                <div>
                  {links.map(([key, Icon]) => (
                    <button
                      key={key}
                      aria-current={key === tab}
                      onClick={() => go(key)}
                    >
                      <Icon />
                      {labelFor(key)}
                      {key === tab && <FiCheck />}
                    </button>
                  ))}
                </div>
              </div>
            ) : null,
          )}
        </div>
      </dialog>
    </nav>
  );
}
