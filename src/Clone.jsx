import { siteName } from "./siteAddress.js";
import { capture } from "./Visual";
import { fibrePage } from "./fibreImport";
import { extractDetails, pastedPage } from "./importPage";
import React, { useRef, useEffect, useState } from "react";
import { api, client } from "./store";
import { makeBlock } from "./Blocks";
import { PublicSite } from "./main";
import { publicCopy } from "./publication";
const example = "https://netash.co.ke/studio-example.html";
const text = (node, n = 1200) =>
  node?.textContent.replace(/\s+/g, " ").trim().slice(0, n) || "";
function imageUrl(src, base) {
  if (!src) return "";
  try {
    const u = new URL(src, base);
    if (
      base &&
      new URL(base).hostname === "raw.githubusercontent.com" &&
      src.startsWith("/") &&
      !src.startsWith("//")
    ) {
      u.pathname =
        "/" +
        new URL(base).pathname.split("/").slice(1, 4).join("/") +
        u.pathname;
    }
    if (
      u.protocol !== "https:" ||
      u.username ||
      u.password ||
      u.port ||
      !/^([a-z0-9-]+\.)+[a-z]{2,63}$/.test(u.hostname) ||
      /\.(local|internal|lan|localhost)$/.test(u.hostname) ||
      u.href.length > 1800
    )
      return "";
    return u.href;
  } catch {
    return "";
  }
}
function rebuild(html, base, preserve) {
  // Inert template contents never enter the document. Only text and image URLs are used.
  const template = document.createElement("template");
  template.innerHTML = html;
  const doc = template.content;
  const fibre = preserve && fibrePage(doc, base);
  if (fibre) return fibre;
  if (preserve) {
    const copy = capture(html, base);
    if (new Blob([JSON.stringify(copy)]).size > 2200000)
      throw Error(
        "This page exceeds the draft limit. Try Studio blocks or paste a smaller section.",
      );
    return copy;
  }
  const css = Array.from(doc.querySelectorAll("style"))
    .map((x) => x.textContent)
    .join(" ")
    .slice(0, 60000);
  const bg =
    css.match(
      /(?:body|:root)\s*\{[^}]*?background(?:-color)?\s*:\s*(#[a-f\d]{6})\b/i,
    )?.[1] || "#0b151d";
  const dark =
    parseInt(bg.slice(1, 3), 16) * 0.3 +
      parseInt(bg.slice(3, 5), 16) * 0.6 +
      parseInt(bg.slice(5), 16) * 0.1 <
    158;
  const theme = doc.querySelector('meta[name="theme-color"]')?.content;
  doc
    .querySelectorAll(
      "script,style,noscript,svg,iframe,object,form,nav,footer,aside,button,template,[hidden],[aria-hidden=true]",
    )
    .forEach((x) => x.remove());
  const { hero, heading, sub, brand, social } = extractDetails(
    doc,
    base,
    imageUrl,
    text,
  );
  const root = doc.querySelector("main,[role=main]") || doc;
  const title =
    text(root.querySelector("h1"), 90) ||
    brand ||
    heading ||
    text(doc.querySelector("title"), 90) ||
    "My website";
  const description =
    doc.querySelector('meta[name="description"]')?.content?.slice(0, 400) || "";
  let intro = "",
    portrait = hero || "",
    section,
    row;
  const blocks = [];
  const addSection = (name) => {
    section = { ...makeBlock("Feature"), title: name, columns: 1 };
    blocks.push(section);
    row = null;
  };
  const addRow = (name) => {
    if (!section) addSection("Highlights");
    row = [name || section.title, "", "", "", ""];
    section.items.push(row);
  };
  const nodes = [
    ...root.querySelectorAll("h1,h2,h3,h4,p,li,img,blockquote"),
  ].slice(0, 450);
  for (const el of nodes) {
    if (
      blocks.length > 25 ||
      (el.closest("li,blockquote") &&
        el.parentElement?.closest("li,blockquote") &&
        el.tagName !== "IMG")
    )
      continue;
    const v = text(el);
    if (el.tagName === "IMG") {
      const url = imageUrl(
        el.getAttribute("data-src") || el.getAttribute("src"),
        base,
      );
      if (!url || el.getAttribute("width") === "1") continue;
      if (!portrait && !section) {
        portrait = url;
        continue;
      }
      if (!row || row[2])
        addRow(
          el.getAttribute("alt")?.slice(0, 100) || section?.title || "Gallery",
        );
      row[2] = url;
      continue;
    }
    if (!v || (el.tagName === "H1" && v === title)) continue;
    if (/^H[12]$/.test(el.tagName)) {
      addSection(v.slice(0, 120));
      continue;
    }
    if (/^H[34]$/.test(el.tagName)) {
      addRow(v.slice(0, 120));
      continue;
    }
    if (!intro && !section) {
      intro = v;
      continue;
    }
    if (!row || row[1].length > 1400 || el.tagName === "LI")
      addRow(el.tagName === "LI" ? v.slice(0, 65) : "");
    row[1] = [row[1], v].filter(Boolean).join("\n");
  }
  if (!intro && !blocks.some((b) => b.items.length))
    throw Error(
      "This page may need JavaScript to display its content. Open the original, select the visible content, copy it and use Paste page below.",
    );
  const ready = blocks.filter((b) => b.items.length).slice(0, 25);
  for (const b of ready) {
    b.items = b.items.slice(0, 30);
    b.columns = Math.min(3, b.items.length);
  }
  return {
    ...client("Business"),
    demo: true,
    design: "Classic",
    layout: hero ? "Banner" : "Classic",
    first: title,
    seo: title,
    intro: intro || description || title,
    role: heading || text(root.querySelector("small"), 70) || sub || "Overview",
    location: "Online",
    portrait: portrait || social,
    description,
    services: [],
    blocks: ready,
    background: bg,
    accent: /^#[a-f0-9]{6}$/i.test(theme)
      ? theme
      : dark
        ? "#75edd1"
        : "#164887",
    font: /Georgia/i.test(css) ? "Georgia" : "System",
  };
}
async function nativeCopy(slug) {
  const [record] = await api("live?select=body&slug=eq." + slug);
  if (!record) throw Error("This Studio page is not published.");
  let source = record.body;
  if (slug === "netash") {
    const s = source;
    source = {
      ...client("Portfolio"),
      first: [s.first, s.last].filter(Boolean).join(" "),
      intro: s.intro,
      role: s.role,
      location: s.location,
      about: s.about,
      portrait: s.portrait,
      accent: s.accent,
      background: s.background,
      design: "Orbit",
      services: [],
      blocks: [
        {
          ...makeBlock("Feature"),
          title: "Expertise",
          columns: 2,
          items: (s.services || []).map(([a, b]) => [a, b, "", "", ""]),
        },
        ...(s.blocks || []),
      ],
    };
  }
  const copy = publicCopy({ ...source, demo: true });
  const urls = new Set();
  JSON.stringify(copy, (k, v) => {
    if (
      typeof v === "string" &&
      v.startsWith("/api/media?photo=" + slug + "/") &&
      /^\/api\/media\?photo=[a-z0-9-]+\/[a-f0-9-]{36}\.webp$/.test(v)
    )
      urls.add(v);
    return v;
  });
  const photos = new Map();
  let bytes = 0;
  for (const path of urls) {
    const r = await fetch(path, { signal: AbortSignal.timeout(12000) });
    const blob = await r.blob();
    bytes += blob.size;
    if (!r.ok || blob.type !== "image/webp" || bytes > 12000000)
      throw Error("Some photos could not be copied. Try a smaller site.");
    photos.set(
      path,
      await new Promise((ok, no) => {
        const reader = new FileReader();
        reader.onload = () => ok(reader.result);
        reader.onerror = no;
        reader.readAsDataURL(blob);
      }),
    );
  }
  return {
    ...JSON.parse(JSON.stringify(copy, (k, v) => photos.get(v) || v)),
    email: "",
    chat: "",
  };
}
export default function Clone({ token, assigned, sites, close, apply }) {
  const [paste, clip] = useState(""),
    [original, reference] = useState("");
  const modal = useRef(),
    [url, change] = useState(""),
    [preserve, mode] = useState(true),
    [file, upload] = useState(null),
    [busy, lock] = useState(false),
    [err, say] = useState(""),
    [draft, set] = useState(null),
    [slug, address] = useState(""),
    [page, go] = useState(""),
    [allowed, allow] = useState(false),
    [kind, label] = useState("");
  useEffect(() => {
    modal.current.showModal();
  }, []);
  async function inspect(e) {
    e.preventDefault();
    if (!allowed || busy || (draft && !e.nativeEvent.submitter)) return;
    lock(true);
    say("");
    set(null);
    go("");
    reference("");
    try {
      let d;
      const base = url
        ? new URL(/^https?:\/\//i.test(url) ? url : "https://" + url)
        : null;
      if (
        base &&
        (base.protocol !== "https:" || base.username || base.password)
      )
        throw Error("Use a public HTTPS address without a password.");
      if (base && imageUrl(base.href)) reference(base.href);
      if (paste) {
        d = rebuild(paste, base?.href, preserve);
        label("Copied page");
      } else if (file) {
        if (file.size > 1500000) throw Error("Use an HTML file under 1.5 MB.");
        d = rebuild(await file.text(), base?.href, preserve);
        label("HTML file");
      } else {
        const link = base;
        if (link.protocol !== "https:" || link.username || link.password)
          throw Error("Enter a public HTTPS link.");
        const local = ["netash.co.ke", "www.netash.co.ke"].includes(
          link.hostname,
        );
        const match =
          local &&
          link.pathname.match(
            /^\/sites\/([a-z0-9-]{2,49})(?:\/[a-z0-9-]+)?\/?$/,
          );
        if (match || (local && link.pathname === "/")) {
          d = await nativeCopy(match ? match[1] : "netash");
          label(
            match ? "Studio site · all public pages" : "Portfolio adaptation",
          );
        } else {
          let body;
          if (link.href === example)
            body = {
              html: await (await fetch("/studio-example.html")).text(),
              base: example,
            };
          else {
            const r = await fetch("/api/clone", {
              method: "POST",
              headers: {
                Authorization: "Bearer " + token,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ url: link.href }),
              signal: AbortSignal.timeout(25000),
            });
            body = await r.json();
            if (!r.ok) throw Error(body.message);
          }
          d = rebuild(body.html, body.base, preserve);
          label(body.git ? "GitHub HTML" : "Website HTML");
        }
      }
      address(
        (d.first
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .slice(0, 40)
          .replace(/^-|-$/g, "") || "site") + "-copy",
      );
      set(d);
    } catch (error) {
      say(error.message || "Try a different page.");
    } finally {
      lock(false);
    }
  }
  return (
    <dialog
      className="template-dialog"
      ref={modal}
      onCancel={close}
      aria-label="Clone Mode"
    >
      <header>
        <strong>NETASH / Clone Mode</strong>
        <button onClick={close}>Close ×</button>
      </header>
      <div className="t-work">
        <form onSubmit={inspect}>
          <h2>Bring in a page</h2>
          <fieldset disabled={busy}>
            <label>
              Website or GitHub URL
              <input
                type="text"
                placeholder="https://…"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck="false"
                value={url}
                onChange={(e) => {
                  change(e.target.value.trim());
                  reference("");
                  say("");
                  set(null);
                }}
              />
            </label>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.form.elements.sourceFile.value = "";
                upload(null);
                clip("");
                reference("");
                change(example);
                set(null);
                say("");
              }}
            >
              Try Kipepeo House
            </button>
            <label>
              Import style
              <select
                value={preserve ? "layout" : "blocks"}
                onChange={(e) => {
                  mode(e.target.value === "layout");
                  set(null);
                  say("");
                }}
              >
                <option value="layout">Preserve layout</option>
                <option value="blocks">Studio blocks</option>
              </select>
            </label>
            <small>
              {preserve
                ? "Keep the original design. Check for missing styles or images before saving."
                : "Rebuild with standard Studio sections and controls."}
            </small>
            <label>
              Or upload HTML
              <input
                type="file"
                name="sourceFile"
                accept=".html,.htm,text/html"
                onChange={(e) => {
                  upload(e.target.files[0]);
                  clip("");
                  say("");
                  set(null);
                }}
              />
            </label>
            <label>
              Paste page
              <textarea
                rows="2"
                value={paste ? "Page copied. Select Preview import." : ""}
                onChange={() => {}}
                placeholder="Paste content copied from the open page"
                onPaste={(e) => {
                  e.preventDefault();
                  const plain = e.clipboardData.getData("text/plain").trim();
                  const html = /^(?:<!doctype html|<html[ >])/i.test(plain)
                    ? plain
                    : pastedPage(e.clipboardData);
                  if (html.length > 1500000)
                    return say("Copy a smaller section.");
                  e.currentTarget.form.elements.sourceFile.value = "";
                  upload(null);
                  clip(html);
                  set(null);
                  say("");
                }}
              />
            </label>
            {paste && (
              <button
                type="button"
                onClick={() => {
                  clip("");
                  set(null);
                }}
              >
                Clear copied page
              </button>
            )}
            <small>
              For dynamic websites, open the page in a browser, select the
              visible content and copy it here. You can also paste the full
              rendered HTML. Keep its original address above for images.
            </small>
            <small>
              Public pages only. For GitHub, use a repository with index.html or
              a specific HTML file. A file upload can use the URL above for
              relative images.
            </small>
            <label>
              <input
                type="checkbox"
                checked={allowed}
                onChange={(e) => allow(e.target.checked)}
              />{" "}
              I own this content or have permission to reuse it.
            </label>
            <button
              className="go"
              disabled={!allowed || (!url && !file && !paste) || !!draft}
            >
              Preview import
            </button>
            <p role="status">{busy ? "Reading page…" : err}</p>
            {original && (
              <p>
                <a href={original} target="_blank" rel="noreferrer">
                  Open original page ↗
                </a>
              </p>
            )}
            {draft && (
              <>
                <p>
                  {kind} ·{" "}
                  {draft.visual
                    ? draft.visual.images +
                      " images · " +
                      draft.visual.styles.length +
                      " styles · linked assets"
                    : draft.blocks.length +
                      " sections · " +
                      draft.blocks.reduce((n, b) => n + b.items.length, 0) +
                      " items"}
                </p>
                <label>
                  {draft.visual ? "Project name" : "Site name"}
                  <input
                    value={draft.first}
                    onChange={(e) =>
                      set({
                        ...draft,
                        first: e.target.value,
                        seo: e.target.value,
                      })
                    }
                  />
                </label>
                {!assigned && (
                  <label>
                    New address · netash.co.ke/
                    <input
                      value={slug}
                      onChange={(e) => address(e.target.value.toLowerCase())}
                    />
                  </label>
                )}
                <button
                  className="t-use"
                  type="button"
                  disabled={!allowed || !draft.first.trim()}
                  onClick={() => {
                    if (
                      !assigned &&
                      (!siteName(slug) ||
                        sites.includes(slug))
                    )
                      return say(
                        "Choose a unique address, 2–49 lowercase letters, numbers or hyphens.",
                      );
                    apply(
                      { ...draft, projectName: draft.first },
                      assigned || slug,
                    );
                  }}
                >
                  {assigned ? "Try in my draft" : "Create private clone"}
                </button>
              </>
            )}
          </fieldset>
        </form>
        <div
          className="t-preview"
          onClickCapture={(e) => {
            const a = e.target.closest("a");
            if (a) {
              e.preventDefault();
              if (a.hasAttribute("data-page")) go(a.dataset.page);
              else if (a.hash)
                e.currentTarget.querySelector(a.hash)?.scrollIntoView();
            }
          }}
        >
          {draft ? (
            <PublicSite
              data={draft}
              slug="import-preview"
              previewPage={page}
              key={page}
            />
          ) : (
            <div className="clone-guide">
              <small>PRIVATE PREVIEW</small>
              <h2>Start with a site you already have.</h2>
              <p>
                Studio copies a published Studio project’s public layout and
                sections. Your main portfolio becomes an editable portfolio
                starter.
              </p>
              <p>
                Preserve layout brings in one page with its original structure,
                colours and styling. Switch to Studio blocks if the site depends
                on scripts or blocks its stylesheets. External images remain
                linked. Replace them with your own uploads before publishing.
              </p>
              <p>
                Scripts, forms, logins, database connections, checkout and
                custom app code stay out. Review the page here, then edit a
                private demo.
              </p>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
