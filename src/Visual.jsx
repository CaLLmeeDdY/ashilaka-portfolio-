import React, { useEffect, useRef, useState } from "react";
import { client } from "./store";

// Store a passive tree. Recheck tags and attributes at display time too, since
// drafts can come from another editor. No imported markup becomes srcDoc.
const htmlTags = new Set(
  "body main header nav footer aside section article address div span h1 h2 h3 h4 h5 h6 p ol ul li dl dt dd b strong em i s small sub sup mark a button img figure figcaption picture blockquote cite q pre code kbd samp time abbr del ins u hr br wbr table caption colgroup col thead tbody tfoot tr td th details summary center label bdi bdo".split(
    " ",
  ),
);
const svgTags = new Set(
  "svg g path circle rect line polyline polygon ellipse text tspan defs linearGradient radialGradient stop clipPath mask".split(
    " ",
  ),
);
const attrs = new Set(
  "id class style title lang dir alt width height colspan rowspan role open hidden viewBox preserveAspectRatio d fill stroke stroke-width stroke-linejoin stroke-linecap fill-rule clip-rule points transform x y x1 x2 y1 y2 cx cy r rx ry opacity offset stop-color stop-opacity".split(
    " ",
  ),
);
const attr = (k) =>
  attrs.has(k) ||
  /^(?:aria-[a-z-]+|data-v-[a-f0-9]+|data-(?:theme|aos|state|color-scheme|elementor-id|elementor-type))$/.test(
    k,
  );
const image = (v) =>
  typeof v === "string" &&
  (/^data:image\/(?:png|jpe?g|gif|webp|avif);base64,[a-z0-9+/=]+$/i.test(v) ||
    /^\/api\/media\?photo=[a-z0-9-]+\/[a-f0-9-]+\.webp$/.test(v))
    ? v
    : remote(v);
function remote(s, base) {
  if (!s || typeof s !== "string") return "";
  try {
    const u = new URL(s, base);
    if (
      base?.startsWith("https://raw.githubusercontent.com/") &&
      /^\/(?!\/)/.test(s)
    )
      u.pathname =
        "/" +
        new URL(base).pathname.split("/").slice(1, 4).join("/") +
        u.pathname;
    return u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      !u.port &&
      /^([a-z0-9-]+\.)+[a-z]{2,63}$/.test(u.hostname) &&
      !/\.(local|internal|lan|localhost|home|onion)$/.test(u.hostname)
      ? u.href
      : "";
  } catch {
    return "";
  }
}
function css(text, base) {
  return text
    .replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi, (_, q, v) =>
      v.startsWith("#") ? _ : 'url("' + (image(v) || remote(v, base)) + '")',
    )
    .replace(
      /@import\s+["']([^"']+)["']/gi,
      (_, v) => '@import "' + remote(v, base) + '"',
    );
}
export function capture(html, url) {
  const doc = document.implementation.createHTMLDocument("");
  doc.documentElement.innerHTML = html;
  const base =
    remote(doc.querySelector("base[href]")?.getAttribute("href"), url) || url;
  const nodes = [],
    styles = [];
  let images = 0,
    words = 0;
  for (const el of doc.querySelectorAll('style,link[rel~="stylesheet"]')) {
    const href = remote(el.getAttribute("href"), base),
      media = el.getAttribute("media") || "";
    if (el.localName === "style")
      styles.push({ css: css(el.textContent, base), media });
    else if (href) styles.push({ href, media });
  }
  function properties(el) {
    const obj = {};
    for (const a of el.attributes)
      if (attr(a.name))
        obj[a.name] = a.name === "style" ? css(a.value, base) : a.value;
    return obj;
  }
  function visit(el, parent, depth) {
    if (depth > 90 || nodes.length > 12000)
      throw Error(
        "This layout is too large. Try Studio blocks or copy a smaller section.",
      );
    if (el.nodeType === 3) {
      if (el.data.trim()) words++;
      parent.push(el.data);
      return;
    }
    if (el.nodeType !== 1) return;
    let tag = el.localName;
    if (
      /^(script|style|link|meta|template|iframe|noscript|object|embed|input|textarea|select|option|audio|source|canvas|dialog|base|head|title)$/.test(
        tag,
      )
    )
      return;
    if (/^(form|fieldset|video)$/.test(tag) || tag.includes("-")) tag = "div";
    if (!htmlTags.has(tag) && !svgTags.has(tag)) return;
    const a = properties(el),
      children = [],
      id = nodes.length;
    if (tag === "img") {
      const srcset =
        el.getAttribute("data-srcset") || el.getAttribute("srcset") || "";
      const src =
        el.getAttribute("data-src") ||
        el.getAttribute("data-lazy-src") ||
        el.getAttribute("data-original") ||
        srcset.split(",").at(-1).trim().split(/\s/)[0] ||
        el.getAttribute("src");
      a.src = image(src) || remote(src, base);
      if (a.src) images++;
    }
    if (el.getAttribute("poster") || el.getAttribute("data-bg")) {
      const bg = remote(
        el.getAttribute("poster") || el.getAttribute("data-bg"),
        base,
      );
      if (bg) a.style = (a.style || "") + ';background-image:url("' + bg + '")';
    }
    parent.push(id);
    nodes.push({ tag, a, children });
    for (const child of el.childNodes) visit(child, children, depth + 1);
  }
  visit(doc.body, [], 0);
  if (!words && !images)
    throw Error(
      "This page may need JavaScript. Open it, select the rendered page, copy it and use Paste page with the original URL.",
    );
  const visual = {
    nodes,
    styles,
    root: properties(doc.documentElement),
    images,
  };
  const name = (
    doc.querySelector("h1")?.textContent?.trim() ||
    doc.title ||
    "Imported page"
  )
    .replace(/\s+/g, " ")
    .slice(0, 100);
  return {
    ...client("Business"),
    first: name,
    seo: doc.title || name,
    role: "",
    intro: "",
    location: "",
    services: [],
    blocks: [],
    demo: true,
    design: "Visual",
    visual,
  };
}
const shell = `<!doctype html><html><head><meta charset="utf-8"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'none'; style-src 'unsafe-inline' https:; img-src data: https:; font-src data: https:; form-action 'none'; base-uri 'none'; object-src 'none'"></head><body></body></html>`;
function attributes(el, a) {
  for (const [k, v] of Object.entries(a)) if (attr(k)) el.setAttribute(k, v);
}
function paint(el, n) {
  const { a, edit = {} } = n;
  el.removeAttribute("style");
  if (a.style) el.setAttribute("style", a.style);
  if (n.tag === "img") {
    const src = image(edit.photo || a.src);
    if (!src) el.removeAttribute("src");
    if (src && el.getAttribute("src") !== src) el.setAttribute("src", src);
  } else if (edit.photo && image(edit.photo)) {
    el.style.setProperty(
      "background-image",
      'url("' + image(edit.photo) + '")',
      "important",
    );
    el.style.setProperty("background-size", "cover", "important");
  }
  for (const k of ["color", "background-color"])
    if (/^#[a-f0-9]{6}$/i.test(edit[k]))
      el.style.setProperty(k, edit[k], "important");
  n.children.forEach((v, i) => {
    if (typeof v === "string") {
      const text = edit.text?.[i] ?? v;
      if (el.childNodes[i]?.data !== text) el.childNodes[i].data = text;
    }
  });
}
function change(d, patch, id, delta) {
  const nodes = d.visual.nodes.slice(),
    node = nodes[id];
  nodes[id] = { ...node, edit: { ...node.edit, ...delta } };
  patch({ visual: { ...d.visual, nodes } });
}
export function Inspector({ d, patch, selection, setSelection, Picture }) {
  const { nodes } = d.visual,
    id = selection?.id ?? 0,
    n = nodes[id] || nodes[0],
    edit = n.edit || {};
  const update = (delta) => change(d, patch, nodes[id] ? id : 0, delta);
  return (
    <div className="tip">
      <b>Original layout · {n.tag}</b>
      <p>
        Click a heading, paragraph or picture to edit it here. Double-click
        plain text to type directly. Enter applies your edit and Esc cancels.
        Drop a photo directly onto the page to replace an image or background.
      </p>
      {selection?.parents?.length > 0 && (
        <button
          type="button"
          onClick={() =>
            setSelection({
              id: selection.parents[0],
              parents: selection.parents.slice(1),
            })
          }
        >
          Select surrounding area ↑
        </button>
      )}
      {n.children.map((v, i) =>
        typeof v === "string" && v.trim() ? (
          <label key={i}>
            Text
            <textarea
              rows={Math.min(8, Math.ceil(v.length / 35) + 1)}
              value={edit.text?.[i] ?? v}
              onChange={(e) =>
                update({ text: { ...edit.text, [i]: e.target.value } })
              }
            />
          </label>
        ) : null,
      )}
      {n.tag !== "img" &&
        ["color", "background-color"].map((k, i) => (
          <label key={k}>
            {i ? "Background" : "Text colour"}
            <input
              type="color"
              value={edit[k] || selection?.[k] || (i ? "#ffffff" : "#111111")}
              onChange={(e) => update({ [k]: e.target.value })}
            />
          </label>
        ))}
      <p>{n.tag === "img" ? "Replace picture" : "Background picture"}</p>
      <Picture
        value={edit.photo || n.a.src || ""}
        onChange={(photo) => update({ photo })}
      />
      <button
        type="button"
        disabled={!n.edit}
        onClick={() =>
          update({ photo: "", color: "", "background-color": "", text: {} })
        }
      >
        Restore this element
      </button>
      <p>
        External images, fonts and styles remain linked. Forms, links and
        scripts are inactive. Use Studio blocks instead for a working contact or
        order flow.
      </p>
    </div>
  );
}
export default function Visual({ d, patch, choose, readImage, style }) {
  const frame = useRef(),
    live = useRef(),
    mounted = useRef(),
    [ready, mark] = useState(0),
    [issues, warn] = useState(0);
  const { nodes, styles, root } = d.visual;
  live.current = { d, patch, choose, readImage };
  useEffect(() => {
    if (!ready) return;
    const doc = frame.current.contentDocument,
      els = [],
      ids = new WeakMap();
    mounted.current = els;
    const issue = () => warn((n) => n + 1);
    attributes(doc.documentElement, root);
    for (const s of styles) {
      const el = doc.createElement(s.href ? "link" : "style");
      el.media = s.media || "all";
      if (s.href) {
        if (!remote(s.href)) continue;
        el.rel = "stylesheet";
        el.href = s.href;
        el.onerror = issue;
      } else el.textContent = s.css;
      doc.head.append(el);
    }
    const rules = doc.createElement("style");
    rules.textContent =
      "html{scroll-behavior:auto!important}body{pointer-events:auto!important} [data-aos],.wow,.elementor-invisible,.reveal,.swiper-slide:first-child{visibility:visible!important;opacity:1!important;transform:none!important} .preloader,#preloader,.page-loader{display:none!important}" +
      (live.current.patch
        ? "body *:hover:not(:has(*:hover)){outline:2px solid #00a6ff!important;cursor:pointer!important}"
        : "");
    doc.head.append(rules);
    const data = live.current.d.visual.nodes;
    function create(id, level) {
      const n = data[id];
      if (
        !n ||
        level > 95 ||
        els[id] ||
        !(htmlTags.has(n.tag) || svgTags.has(n.tag))
      )
        return null;
      const el =
        id === 0
          ? doc.body
          : svgTags.has(n.tag)
            ? doc.createElementNS("http://www.w3.org/2000/svg", n.tag)
            : doc.createElement(n.tag);
      els[id] = el;
      ids.set(el, id);
      attributes(el, n.a);
      if (n.tag === "img") el.onerror = issue;
      for (const child of n.children) {
        const next =
          typeof child === "string"
            ? doc.createTextNode(child)
            : Number.isInteger(child)
              ? create(child, level + 1)
              : null;
        if (next) el.append(next);
      }
      paint(el, n);
      return el;
    }
    create(0, 0);
    function select(e) {
      e.preventDefault();
      const now = live.current;
      if (!now.patch || e.target.isContentEditable) return;
      const chain = e.composedPath().filter((el) => ids.has(el));
      if (!chain.length) return;
      const computed = doc.defaultView.getComputedStyle(chain[0]);
      const hex = (v) =>
        !/^rgba?\(/.test(v)
          ? "#000000"
          : "#" +
            v
              .match(/\d+/g)
              .slice(0, 3)
              .map((x) => Number(x).toString(16).padStart(2, "0"))
              .join("");
      now.choose({
        id: ids.get(chain[0]),
        parents: chain.slice(1).map((x) => ids.get(x)),
        color: hex(computed.color),
        "background-color": hex(computed.backgroundColor),
      });
    }
    doc.addEventListener("click", select);
    function write(e) {
      const el = e.target,
        id = ids.get(el),
        now = live.current;
      if (
        !now.patch ||
        id === undefined ||
        el.isContentEditable ||
        el.childNodes.length !== 1 ||
        el.firstChild.nodeType !== 3 ||
        !el.textContent.trim() ||
        el.namespaceURI !== "http://www.w3.org/1999/xhtml"
      )
        return;
      e.preventDefault();
      const before = el.textContent;
      el.contentEditable = "plaintext-only";
      el.focus();
      doc.getSelection().selectAllChildren(el);
      let cancel = false;
      const key = (event) => {
        if (["Enter", "Escape"].includes(event.key) && !event.isComposing) {
          event.preventDefault();
          cancel = event.key === "Escape";
          el.blur();
        }
      };
      el.addEventListener("keydown", key);
      el.addEventListener(
        "blur",
        () => {
          el.removeEventListener("keydown", key);
          el.removeAttribute("contenteditable");
          const next = el.textContent;
          el.textContent = before;
          if (!cancel && next !== before && mounted.current === els)
            change(live.current.d, live.current.patch, id, {
              text: { 0: next },
            });
        },
        { once: true },
      );
    }
    doc.addEventListener("dblclick", write);
    doc.addEventListener("dragover", (e) => e.preventDefault());
    doc.addEventListener("drop", async (e) => {
      select(e);
      const now = live.current,
        file = e.dataTransfer.files[0],
        id = ids.get(e.target);
      if (!now.patch || !file || id === undefined) return;
      try {
        const photo = await now.readImage(file);
        if (mounted.current === els)
          change(live.current.d, live.current.patch, id, { photo });
      } catch (err) {
        alert(err.message);
      }
    });
    return () => {
      mounted.current = null;
      doc.removeEventListener("click", select);
      doc.removeEventListener("dblclick", write);
      doc.body.replaceChildren();
      doc.head.querySelectorAll("style,link").forEach((el) => el.remove());
    };
  }, [ready, styles, root]);
  useEffect(() => {
    const els = mounted.current;
    if (els)
      nodes.forEach((n, i) => {
        if (els[i] && els[i].__last !== n) {
          paint(els[i], n);
          els[i].__last = n;
        }
      });
  }, [nodes, ready]);
  return (
    <>
      <iframe
        title="Imported layout"
        ref={frame}
        sandbox="allow-same-origin"
        referrerPolicy="no-referrer"
        srcDoc={shell}
        onLoad={() => mark((n) => n + 1)}
        style={{
          width: "100%",
          height: "100dvh",
          display: "block",
          border: 0,
          background: "white",
          ...style,
        }}
      />
      {issues > 0 && (patch || d.demo) && (
        <small
          style={{
            display: "block",
            position: patch ? "absolute" : "sticky",
            bottom: 0,
            zIndex: 3,
            background: "#242b32",
            color: "white",
            padding: 8,
          }}
        >
          Some remote photos or styles failed to load. Replace missing photos or
          try Studio blocks.
        </small>
      )}
    </>
  );
}
