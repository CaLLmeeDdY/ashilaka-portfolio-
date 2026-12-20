import {Identity,Sky,Avatar} from "./Identity"
import BusinessDesk from "./BusinessDesk"
import React, { useState, useEffect } from "react";
import { api, pathFor } from "./store";
import "./dashboard.css";

export function Pattern({ seed = 0 }) {
  return (
    <svg
      aria-hidden="true"
      className="contour"
      viewBox="0 0 680 240"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      stroke="currentColor"
    >
      {Array.from({ length: 35 }, (_, i) => (
        <path
          key={i}
          opacity={0.22 + i * 0.019}
          d={
            "M-35 " +
            (208 + i * 3) +
            " C170 " +
            (340 - i * 6) +
            " 170 " +
            (-160 + seed * 13 + i * 9) +
            " 366 " +
            (93 + i * 3) +
            " S575 " +
            (310 - i * 12) +
            " 748 " +
            (5 + i * 7)
          }
        />
      ))}
    </svg>
  );
}
export function useLook(scope) {
  const key = "netash-desk-" + scope;
  const read = () => {
    try {
      const v = localStorage.getItem(key);
      return ["Plum", "Daylight", "Ocean"].includes(v) ? v : "Ocean";
    } catch {
      return "Ocean";
    }
  };
  const [look, choose] = useState(read);
  useEffect(() => choose(read()), [key]);
  return [
    look,
    <select
      className="look"
      aria-label="Dashboard theme"
      title="Dashboard theme"
      value={look}
      onChange={(e) => {
        choose(e.target.value);
        try {
          localStorage.setItem(key, e.target.value);
        } catch {}
      }}
    >
      <option>Ocean</option>
      <option>Plum</option>
      <option>Daylight</option>
    </select>,
  ];
}
export default function Dashboard({
  manager,
  sites,
  reviews,
  pending,
  enter,
  openReview,
  refresh,
  token,
  lookControl,
  busy,
  msg,
  exit,
  email,
  unsaved,
}) {
  const [search, find] = useState(""),
    [filter, pick] = useState("All"),
    [names, set] = useState([]),
    [published, live] = useState([]),
    [issue, warn] = useState("");
  const [panel,open]=useState("projects"),[identity,record]=useState(),[failure,fail]=useState(false)
  const profile=identity?.body||{}
  function loadProfile(){
    fail(false)
    api("profiles?select=body,rev",token).then(rows=>record(rows[0]||null)).catch(()=>fail(true))
  }
  useEffect(loadProfile,[token])
  const reviewOnly = reviews.filter((x) => !sites.includes(x.slug));
  const all = [
    ...new Set([
      ...(manager ? ["netash"] : []),
      ...sites,
      ...reviewOnly.map((x) => x.slug),
    ]),
  ];
  const queue = pending.map((x) => x.slug);
  const title = (slug) => {
    const info = names.find((x) => x.slug === slug);
    return slug === "netash"
      ? "Edwin Ashilaka Ouma"
      : info?.project ||
          reviews.find((x) => x.slug === slug)?.project ||
          info?.title ||
          slug;
  };
  const shown = all.filter(
    (x) =>
      (filter === "All" ||
        (filter === "For review"
          ? queue.includes(x)
          : filter === "Live"
            ? published.includes(x)
            : reviewOnly.some((s) => s.slug === x))) &&
      (title(x) + " " + x).toLowerCase().includes(search.toLowerCase().trim()),
  );
  useEffect(() => {
    let active = true;
    const items = all.filter((x) => /^[a-z0-9-]+$/.test(x));
    async function read() {
      try {
        const metadata = await api(
          "drafts?select=slug,project:body->>projectName,title:body->>first",
          token,
        );
        if (active) set(metadata);
        let links = [];
        for (let i = 0; i < items.length; i += 60)
          links.push(
            ...(await api(
              "live?select=slug&slug=in.(" +
                items.slice(i, i + 60).join(",") +
                ")",
            )),
          );
        if (active) {
          live(links.map((x) => x.slug));
          warn("");
        }
      } catch {
        if (active)
          warn("Some site details are unavailable. Refresh to try again.");
      }
    }
    read();
    return () => {
      active = false;
    };
  }, [sites, token]);
  return (
    <div className="space">
      <header className="spacebar">
        <strong>
          <span className="nmark">N</span> NETASH <span>/</span>{" "}
          {manager ? "Studio" : "Client portal"}
        </strong>
        <div>
          {manager&&panel==="projects"&&<button className="go" onClick={()=>open("business")}>Business</button>}
          {panel!=="projects"&&<button onClick={()=>open("projects")}>← Projects</button>}
          <button className="identity-button" aria-label={failure?"Retry profile":"My profile"} disabled={identity===undefined&&!failure} onClick={()=>failure?loadProfile():open("profile")}><Avatar profile={profile}/>{failure?"Retry profile":"My profile"}</button>
          {lookControl}
          <button onClick={exit} disabled={busy}>
            Sign out
          </button>
        </div>
      </header>
      {panel==="profile"?<div className="board"><Identity profile={profile} token={token} email={email} row={identity} saved={record} close={()=>open("projects")}/></div>:manager&&panel==="business"?<BusinessDesk token={token} sites={all} close={()=>open("projects")}/>:<div className="board">
        <section className="welcome">
          <div className="welcome-sky"><Sky scene={profile.scene||"Orbit"} plum={!manager}/></div>
          <div>
            <small>
              {profile.name || (manager?"EDWIN ASHILAKA":"CLIENT")} · {manager?"SUPER ADMIN":"WORKSPACE"}
            </small>
            <h1>{manager ? "Studio overview" : "My websites"}</h1>
            <p>
              {manager
                ? "Create websites, manage client access and review submissions."
                : "Open a project to edit your draft or review the version Edwin shared."}
            </p>
            {manager ? (
              <div className="quick">
                <button
                  className="go"
                  onClick={() => enter("netash", "new")}
                  disabled={busy}
                >
                  ＋ New project
                </button>
                <button
                  onClick={() => enter("netash", "templates")}
                  disabled={busy}
                >
                  Templates
                </button>
                <button
                  onClick={() => enter("netash", "clone")}
                  disabled={busy}
                >
                  Clone Mode
                </button>
              </div>
            ) : (
              <small>{email || "Invitation access"}</small>
            )}
          </div>
        </section>
        <div className="metrics">
          <div>
            <strong>{all.length}</strong>{" "}
            {manager ? "Projects" : "Assigned sites"}
          </div>
          <div>
            <strong>{published.length}</strong> Published
          </div>
          <div>
            <strong>{manager ? queue.length : sites.length}</strong>{" "}
            {manager ? "Awaiting review" : "Editable"}
          </div>
        </div>
        {unsaved && (
          <p>
            <button disabled={busy} onClick={() => enter(unsaved, "edit")}>
              Resume {unsaved} ↗
            </button>{" "}
            This draft has unsaved edits.
          </p>
        )}
        <div className="projects-head">
          <h2>{manager ? "Projects" : "Your access"}</h2>
          <input
            aria-label="Find project"
            type="search"
            placeholder="Search projects"
            value={search}
            onChange={(e) => find(e.target.value)}
          />
          <button disabled={busy} onClick={refresh}>
            Refresh
          </button>
        </div>
        <div className="quick">
          {[
            "All",
            "Live",
            ...(manager
              ? ["For review"]
              : reviewOnly.length
                ? ["Review only"]
                : []),
          ].map((x) => (
            <button aria-pressed={filter === x} key={x} onClick={() => pick(x)}>
              {x}
            </button>
          ))}
        </div>
        <div className="board-status" role="status">
          {busy ? "Opening…" : issue || msg}
        </div>
        <div className="projectgrid">
          {shown.map((s, i) => {
            const readOnly = reviewOnly.find((x) => x.slug === s);
            const liveNow = published.includes(s);
            const label = title(s);
            return (
              <article key={s}>
                <div className={"cover tone" + (i % 5)}>
                  <Pattern seed={i % 7} />
                  <strong>{String(label).slice(0, 2).toUpperCase()}</strong>
                  <small>
                    {queue.includes(s)
                      ? "For review"
                      : liveNow
                        ? "● Live"
                        : "Private"}
                  </small>
                </div>
                <div className="info">
                  <small>
                    {manager
                      ? s === "netash"
                        ? "MAIN PORTFOLIO"
                        : "CLIENT PROJECT"
                      : readOnly
                        ? "REVIEW ONLY"
                        : "DRAFT EDITOR"}
                  </small>
                  <h3>{label}</h3>
                  <p>netash.co.ke{pathFor(s)}</p>
                  <div className="quick">
                    {readOnly ? (
                      <button
                        className="go"
                        onClick={() => openReview(readOnly)}
                      >
                        Review site
                      </button>
                    ) : (
                      <>
                        <button
                          className="go"
                          disabled={busy}
                          onClick={() => enter(s, "edit")}
                        >
                          {queue.includes(s) ? "Review draft" : "Edit site"} ↗
                        </button>
                        {manager && s !== "netash" && (
                          <button
                            disabled={busy}
                            onClick={() => enter(s, "Clients")}
                          >
                            Clients
                          </button>
                        )}
                        {!manager && (
                          <button
                            disabled={busy}
                            onClick={() => enter(s, "clone")}
                          >
                            Clone Mode
                          </button>
                        )}
                        <button
                          disabled={busy}
                          onClick={() => enter(s, "Hosting")}
                        >
                          Hosting
                        </button>
                      </>
                    )}
                    {liveNow && (
                      <a target="_blank" rel="noreferrer" href={pathFor(s)}>
                        View live ↗
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        {!shown.length && <p>No matching projects.</p>}
        {!manager && (
          <p>
            Only Edwin can publish. Use Submit for review when your draft is
            ready.
          </p>
        )}
      </div>}
    </div>
  );
}
