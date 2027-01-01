import {PortfolioSkeleton} from './PortfolioMotion'
import StudioLoading from './StudioLoading'
import Signature from "./Signature";
import { sitePath, tenant, pathFor } from "./siteAddress.js";
import Visual from "./Visual";
import Fibre from "./Fibre";
import "./templates.css";
import Art from "./Art";
import { publicCopy } from "./publication";
import { Blocks, PageLinks } from "./Blocks";
import "./builder.css";
import React, { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { original } from "./data";
import { api, safe, photo } from "./store";
import "./studio.css";
import Scene from "./Scene";
const Admin = lazy(() => import("./Admin"));
export function PublicSite({ data: d, slug, previewPage }) {
  if (d.demo && slug !== "netash") d = publicCopy(d);
  const page = previewPage ?? (custom ? undefined : route?.page) ??
    path.match(/^\/pages\/([a-z0-9-]+)$/)?.[1];
  const base = slug === "netash" || custom ? "/pages" : pathFor(slug);
  if (slug === "netash" && !page) return <App data={d} />;
  if (!page && d.signature) return <Signature d={d} base={base}/>;
  if (!page && d.design === "Visual" && d.visual) return (
    <>
      {d.demo && <div className="demo-note" style={{padding:"10px 16px",background:"#10232c",color:"#e6fff7",textAlign:"center"}}>Demo · Preview only · Forms and orders are disabled</div>}
      <Visual d={d} />
    </>
  );
  if (!page && d.design === "Fibre") return <Fibre {...{ d, slug, base }} />;
  const lead = d.blocks?.find((b) => !b.hidden && !b.page && b.items.length);
  const visible = page
    ? (d.blocks || []).filter((b) => !b.hidden && b.page === page)
    : [];
  if (page && !visible.length)
    return (
      <p>
        This page is unavailable.{" "}
        <a href={slug === "netash" || custom ? "/" : base}>Home</a>
      </p>
    );

  return (
    <div
      className={
        (d.scene ? "scenic " + d.scene + (d.motion ? " play " : " ") : "") +
        "client layout-" +
        (d.layout || "Classic") +
        (d.design
          ? " folio " +
            d.design +
            (parseInt(d.background.slice(1, 3), 16) * 0.3 +
              parseInt(d.background.slice(3, 5), 16) * 0.6 +
              parseInt(d.background.slice(5), 16) * 0.1 >
            158
              ? " day"
              : "")
          : "")
      }
      style={{
        background: d.background,
        "--ink": d.background,
        "--buttonText":
          parseInt(d.accent?.slice(1, 3), 16) * 0.3 +
            parseInt(d.accent?.slice(3, 5), 16) * 0.6 +
            parseInt(d.accent?.slice(5), 16) * 0.1 >
          145
            ? "#081419"
            : "#fff",
        "--curve": (d.radius ?? 16) + "px",
        "--gap": (d.gap ?? 60) + "px",
        "--accent": d.accent,
        "--tone": d.accent,
        fontFamily: d.font === "System" ? undefined : d.font,
      }}
    >
      {d.demo && (
        <div className="demo-note">
          {d.design
            ? "Demo · Sample content · Enquiries and payments disabled"
            : "Demo site · Sample basket only · No orders or payments"}
        </div>
      )}
      <nav>
        <strong>
          {page ? (
            <a data-page="" href={slug === "netash" || custom ? "/" : base}>
              ← {d.first}
            </a>
          ) : (
            <span data-edit="first">{d.first}</span>
          )}
        </strong>
        <a href="#contact">
          <span data-edit="hello">{d.hello}</span> ↗
        </a>
      </nav>
      <PageLinks d={d} base={base} />
      {!page && (
        <>
          <section id="home" className="client-hero">
            <div>
              <b>
                <span data-edit="location">{d.location}</span> /{" "}
                <span data-edit="role">{d.role}</span>
              </b>
              <h1 data-edit="first">{d.first}</h1>
              <p data-edit="intro">{d.intro}</p>
              {d.design && lead && (
                <a className="jump-start" href={"#block-" + lead.id}>
                  {lead.title} ↓
                </a>
              )}
            </div>
            {d.scene && <Scene key={d.artwork} d={d} />}
            {!d.scene && !photo(d.portrait) && d.art && <Art kind={d.kind} />}
            {!d.scene && photo(d.portrait) && (
              <img src={photo(d.portrait)} alt={d.first} />
            )}
          </section>
          {d.about && (
            <p id="about" data-edit="about">
              {d.about}
            </p>
          )}
          <div id="expertise" />
          {[...d.services, ...d.extra].map(([title, copy, url, img], i) => (
            <article key={i}>
              <h2>{title}</h2>
              <p>{copy}</p>
              {photo(img) && <img src={photo(img)} alt="" />}
              {safe(url) && <a href={safe(url)}>Learn more ↗</a>}
            </article>
          ))}
        </>
      )}
      <Blocks d={page ? { ...d, blocks: visible } : d} all={!!page} />
      <footer id="contact">
        <h2 data-edit="hello">{d.hello}</h2>
        {d.email && <a href={"mailto:" + d.email}>{d.email}</a>}
        {safe(d.chat) && <a href={safe(d.chat)}>WhatsApp ↗</a>}
        {d.social.map(([a, b], i) => (
          <a key={i} href={safe(b)}>
            {a}
          </a>
        ))}
      </footer>
    </div>
  );
}
const root = createRoot(document.getElementById("root"));
const path = location.pathname.replace(/\/$/, "");
const custom =
  ![
    "netash.co.ke",
    "www.netash.co.ke",
    "localhost",
    "127.0.0.1",
    "[::1]",
  ].includes(location.hostname) && !location.hostname.endsWith(".vercel.app");
const route = sitePath(path);
const slug = route?.slug || "netash";
const subsite = tenant(location.hostname);
if (
  custom ||
  path === "/admin" ||
  path === "/client" ||
  route ||
  path.startsWith("/sites/") ||
  path.startsWith("/pages/")
) {
  document.querySelector('script[type="application/ld+json"]')?.remove();
  document
    .querySelectorAll('[property^="og:"],[name^="twitter:"]')
    .forEach((e) => e.remove());
  document.querySelector('link[rel="canonical"]').href = location.origin + path;
  document.title =
    path === "/client"
      ? "NETASH Client Portal"
      : path === "/admin"
        ? "NETASH Studio"
        : "Portfolio";
  document.querySelector("meta[name=description]").content = "";
}
if (custom) {
  if (path === "/client")
    root.render(
      <a href="https://netash.co.ke/client">Open the client portal</a>,
    );
  else if (path === "/admin")
    root.render(<a href="https://netash.co.ke/admin">Open NETASH Studio</a>);
  else if (path && !path.startsWith("/pages/"))
    root.render(<a href="/">Return home</a>);
  else if (subsite) renderLive(subsite);
  else if (location.hostname.endsWith(".netash.co.ke")) root.render("Address reserved.");
  else {
    root.render("Loading…");
    api("/rest/v1/rpc/studio_domain_site", null, {
      hostname: location.hostname,
    })
      .then((site) =>
        site ? renderLive(site) : root.render("Domain not connected."),
      )
      .catch(() => root.render("Could not check domain. Please refresh."));
  }
} else if (
  path === "" &&
  location.search === "?studioCanvas=1" &&
  parent !== window
) {
  let revision = 0;
  import("./Builder").then(({ startCanvas }) => {
    startCanvas((data, slug, previewPage) =>
      root.render(
        <PublicSite
          previewPage={previewPage}
          data={data}
          slug={slug}
          key={++revision}
        />,
      ),
    );
    parent.postMessage({ type: "studio-ready" }, location.origin);
  });
} else if (path === "/admin" || path === "/client") {
  const params = new URLSearchParams(location.hash.slice(1));
  const ticket = params.get("review");
  // Remove callback credentials before loading the editor or any sign-in widgets.
  const query = new URLSearchParams(location.search);
  const codes = query.getAll("code");
  const authCode = codes.length === 1 && !query.has("error") ? codes[0] : null;
  for (const key of ["code","error","error_code","error_description","access_token","refresh_token","token","token_hash","id_token","provider_token","provider_refresh_token"]) query.delete(key);
  if (location.hash || location.search) history.replaceState(null, "", path + (query.size ? "?" + query : ""));
  const m = document.createElement("meta");
  m.name = "robots";
  m.content = "noindex";
  document.head.append(m);
  root.render(
    <Suspense fallback={<StudioLoading kind="start" label="Opening Studio…"/>}>
      <Admin ticket={ticket} authCode={authCode} />
    </Suspense>,
  );
} else if (!route && path && !/^\/pages\/[a-z0-9-]+$/.test(path)) {
  root.render(<p>This address is unavailable. <a href="/">Return home</a></p>);
} else renderLive(slug);
function renderLive(slug) {
  const primary = !custom && slug === "netash" && !path.startsWith("/pages/");
  root.render(
    primary ? <PortfolioSkeleton/> : <div role="status" style={{minHeight:"100dvh",display:"grid",placeItems:"center",color:"#96e5e4",font:"500 14px system-ui"}}>
      Loading…
    </div>
  );
  api("live?select=body&slug=eq." + slug)
    .then((rows) => {
      const d = rows[0]?.body || (primary ? original : null);
      if (!d) return root.render("This site has not been published.");
      document.title = d.seo || d.first;
      document.querySelector("meta[name=description]").content = d.description || d.intro;
      root.render(<PublicSite slug={slug} data={d} />);
    })
    .catch(() => root.render(
      <div role="alert" style={{textAlign:"center",padding:"30vh 1rem"}}>
        <p>Unable to load this site.</p>
        <button onClick={() => renderLive(slug)}>Try again</button>
      </div>
    ));
}
