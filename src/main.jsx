import React, { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { api, safe, photo } from "./store";
import "./studio.css";
const Admin = lazy(() => import("./Admin"));
export function PublicSite({ data: d, slug }) {
  if (slug === "netash") return <App data={d} />;
  return (
    <div
      className="client"
      style={{
        background: d.background,
        "--tone": d.accent,
        fontFamily: d.font === "System" ? undefined : d.font,
      }}
    >
      <nav>
        <strong>{d.first}</strong>
        <a href="#contact">{d.hello} ↗</a>
      </nav>
      <section>
        <div>
          <b>
            {d.location} / {d.role}
          </b>
          <h1>{d.first}</h1>
          <p>{d.intro}</p>
        </div>
        {photo(d.portrait) && <img src={photo(d.portrait)} alt={d.first} />}
      </section>
      {d.about && <p>{d.about}</p>}
      {[...d.services, ...d.extra].map(([title, copy, url, img], i) => (
        <article key={i}>
          <h2>{title}</h2>
          <p>{copy}</p>
          {photo(img) && <img src={photo(img)} alt="" />}
          {safe(url) && <a href={safe(url)}>Learn more ↗</a>}
        </article>
      ))}
      <footer id="contact">
        <h2>{d.hello}</h2>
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
const slug = path.match(/^\/sites\/([a-z0-9-]{2,49})$/)?.[1] || "netash";
if (path === "/admin" || path.startsWith("/sites/")) {
  document.querySelector('script[type="application/ld+json"]')?.remove();
  document
    .querySelectorAll('[property^="og:"],[name^="twitter:"]')
    .forEach((e) => e.remove());
  document.querySelector('link[rel="canonical"]').href = location.origin + path;
  document.title = path === "/admin" ? "NETASH Studio" : "Portfolio";
  document.querySelector("meta[name=description]").content = "";
}
if (path === "/admin") {
  const params = new URLSearchParams(location.hash.slice(1));
  const recovery =
    params.get("type") === "recovery" ||
    params.has("error") ||
    params.has("error_code");
  const token = params.get("type") === "recovery" && params.get("access_token");
  if (recovery || params.has("access_token"))
    window.history.replaceState(null, "", "/admin");
  const m = document.createElement("meta");
  m.name = "robots";
  m.content = "noindex";
  document.head.append(m);
  root.render(
    <Suspense fallback="Opening Studio…">
      <Admin initial={recovery ? { token, error: !token } : null} />
    </Suspense>,
  );
} else {
  if (slug === "netash") root.render(<App />);
  else root.render("Loading…");
  api("live?select=body&slug=eq." + slug)
    .then((rows) => {
      const d = rows[0]?.body;
      if (d) {
        document.title = d.seo || d.first;
        document.querySelector("meta[name=description]").content =
          d.description || d.intro;
        root.render(<PublicSite slug={slug} data={d} />);
      } else if (slug !== "netash")
        root.render("This site has not been published.");
    })
    .catch(() => {
      if (slug !== "netash")
        root.render("Unable to load this site. Please refresh.");
    });
}
