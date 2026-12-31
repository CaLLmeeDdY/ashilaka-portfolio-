import {reviewPages} from './pages.js';
import {startGoogle,finishGoogle} from './google'
import "./entry-feedback.css";
import LiveAddress from "./LiveAddress";
import { siteName } from "./siteAddress.js";
import { FiExternalLink, FiEye, FiEyeOff, FiArrowRight, FiMail, FiLock, FiUser, FiLayers } from "react-icons/fi";
import PanelMenu, { PanelRail } from "./PanelMenu";
import { Inspector } from "./Visual";
import {LoginArt} from "./Identity";
import Dashboard, { useLook } from "./Dashboard";
import Clone from "./Clone";
import Hosting from "./Hosting";
import Templates from "./Templates";
import { Clients, Review } from "./Clients";
import { compact, expand, storePhotos } from "./cloud";
import { populate } from "./starters";
import { Library, Media, PhotoTools } from "./Media";
import { publicCopy } from "./publication";
import { Canvas, Layout, Additions, Business } from "./Builder";
import { makeBlock, validateSite } from "./Blocks";
import Recovery from "./Recovery";
import React, { useState, useEffect, useRef } from "react";
import { api, client, pathFor, photo, safe } from "./store";
import { original } from "./data";
import { PublicSite } from "./main";

const groups = {
  Profile: "first last role location intro portrait title about more",
  Blocks: "",
  Payments: "",
  Appearance: "accent background font light matrix rain speed density",
  Contact: "hello invite email chat github social",
  Sections: "order serviceIntro services experience extra",
  "App & gallery":
    "work hub version button url notes sha256 testFlight captures equipment",
  Search: "seo description",
};
const names = {
  first: "Name / first line",
  last: "Second line",
  role: "Headline",
  location: "Location",
  intro: "Introduction",
  portrait: "Portrait or cover",
  title: "About heading",
  about: "Biography",
  more: "Second paragraph",
  hello: "Contact heading",
  invite: "Invitation",
  chat: "WhatsApp URL • https://wa.me/…",
  github: "GitHub URL",
  social: "Social links",
  version: "Android version and size",
  button: "Download label",
  url: "APK download URL",
  notes: "Release notes URL",
  sha256: "APK SHA-256",
  testFlight: "TestFlight URL (optional)",
  seo: "Page title",
  description: "Search description",
  light: "Start in light mode",
  matrix: "Show Matrix animation in dark mode",
  rain: "Matrix colour",
  density: "Column spacing",
  speed: "Rain speed",
  work: "App description",
  hub: "Technician Hub description",
  extra: "Additional projects",
  serviceIntro: "Services introduction",
  captures: "Screenshot gallery",
  equipment: "Hardware descriptions",
};
const labels = {
  services: ["Service", "Details"],
  social: ["Label", "URL"],
  experience: ["Title", "Summary"],
  extra: ["Title", "Description", "Link", "Image"],
  captures: ["", "Name", "Description"],
  equipment: ["", "Title", "Description", "Specification", "Feature"],
};
const rich = "intro about more invite work hub description serviceIntro".split(
  " ",
);
const move = (a, i, n) => {
  const b = a.slice();
  b.splice(n, 0, ...b.splice(i, 1));
  return b;
};
async function readImage(file) {
  if (
    !file ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 12000000
  )
    throw Error("Choose a JPEG, PNG or WebP under 12 MB.");
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = img.width * scale;
  c.height = img.height * scale;
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  img.close();
  let data = c.toDataURL("image/webp", 0.82);
  if (data.length > 310000) data = c.toDataURL("image/webp", 0.62);
  return data;
}
function Picture({ value, onChange }) {
  return (
    <div className="picture">
      {photo(value) && <img src={photo(value)} alt="Current selection" />}
      <label
        className="drop-photo"
        onDragOver={(e) => e.preventDefault()}
        onDrop={async (e) => {
          e.preventDefault();
          try {
            onChange(await readImage(e.dataTransfer.files[0]));
          } catch (err) {
            alert(err.message);
          }
        }}
      >
        Drop a photo here or choose a file
        <input
          aria-label="Select image"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={async (e) => {
            try {
              onChange(await readImage(e.target.files[0]));
            } catch (err) {
              alert(err.message);
            }
          }}
        />
      </label>
      <input
        aria-label="Image URL"
        placeholder={
          value?.startsWith("data:") ? "Uploaded photo" : "https://…"
        }
        value={value?.startsWith("data:") ? "" : value || ""}
        onChange={(e) => onChange(e.target.value)}
      />
      <PhotoTools {...{ value, onChange }} />
      {value && <button onClick={() => onChange("")}>Clear image</button>}
    </div>
  );
}
// Keep only the short-lived access token in this tab. Roles always come from the server.
const sessionKey = "netash.studio.session.v1";
function remember(token) {
  try {
    if (token) sessionStorage.setItem(sessionKey, token);
    else sessionStorage.removeItem(sessionKey);
  } catch { /* Private browsing may disable storage. */ }
}
function previousSession() {
  try { return sessionStorage.getItem(sessionKey); }
  catch { return null; }
}

export default function Admin({ initial, ticket, magic }) {
  const [googleReady,setGoogleReady] = useState(false);
  useEffect(()=>{
    if(!initial && !ticket && !magic && !previousSession())
      api('/auth/v1/settings').then(x=>setGoogleReady(x?.external?.google===true)).catch(()=>{});
  },[]);
  const [googleCode] = useState(()=> initial || magic || ticket ? null : new URLSearchParams(location.search).get('code'));
  const [resume] = useState(() => initial || magic ? null : previousSession());
  const [restoring, restoringNow] = useState(Boolean(resume || magic || googleCode));
  const [home, board] = useState(true),
    [reviews, shared] = useState([]),
    [email, account] = useState(""),
    [loaded, active] = useState(false);
  const clientPage = location.pathname.replace(/\/$/, "") === "/client";
  const [look, lookControl] = useLook(clientPage ? "client" : "owner");
  const [templates, browse] = useState(false);
  const Starter = templates === "clone" ? Clone : Templates;
  const [proof, setProof] = useState(null);
  const [checked, approve] = useState(null),
    [pending, queue] = useState([]);
  const [visibleReviews, showReviews] = useState(20);
  const refreshQueue = async (t) => {
    queue(await reviewPages(api,t));
    showReviews(20);
  };
  const [founder, setFounder] = useState(false);
  const [manager, manage] = useState(false);
  const [reviewer, review] = useState(null);
  const [owner, identify] = useState("");
  const [auto, autosave] = useState(true);
  const [publicSlug, setPublicSlug] = useState("");
  const [page, setPage] = useState("");
  const [recovery, recover] = useState(initial);

  const [token, login] = useState(""),
    [msg, say] = useState(""),
    [busy, lock] = useState(false),
    [preview, show] = useState(false);
  const [slug, choose] = useState("netash"),
    [d, set] = useState(original),
    [tab, select] = useState("Profile"),
    [sites, list] = useState([]),
    [history, versions] = useState([]);
  const [dirty, mark] = useState(false),
    [creating, create] = useState(false),
    [version, rev] = useState(null);
  const [caps, setCaps] = useState(false);
  const [reveal, showPassword] = useState(false);
  const confirmed = !!(founder && checked && checked.draft === d && checked.slug === slug && checked.rev === version && !dirty);
  const [selectedNode, setNode] = useState(null);
  const visual = d?.design === "Visual" && d.visual;
  const [focus, focusOn] = useState("home");
  const [past, undoStack] = useState([]),
    [future, redoStack] = useState([]);
  const latest = useRef(d);
  latest.current = d;
  const previous = useRef({ key: "", at: 0 });
  function patch(props) {
    const key = Object.keys(props).join(","),
      now = Date.now();
    if (
      key === "blocks" ||
      key !== previous.current.key ||
      now - previous.current.at > 750
    )
      undoStack((a) => [...a.slice(-24), d]);
    previous.current = { key, at: now };
    redoStack([]);
    set((prev) => ({ ...prev, ...props }));
    mark(true);
    say("Unsaved changes");
  }
  function travel(from, pop, push) {
    if (!from.length) return;
    push((a) => [...a, d]);
    set(from.at(-1));
    pop(from.slice(0, -1));
    mark(true);
    say("Unsaved changes");
    previous.current.key = "";
  }
  function jump(id) {
    const panel = id.startsWith("block-")
      ? "Blocks"
      : {
          home: "Profile",
          about: "Profile",
          projects: "App & gallery",
          equipment: "App & gallery",
          expertise: "Sections",
          experience: "Sections",
          business: "Payments",
          contact: "Contact",
        }[id];
    if (panel) {
      openPanel(panel);
      focusOn(id);
    }
  }
  function resetTrail() {
    setProof(null);
    approve(null);
    setNode(null);
    undoStack([]);
    redoStack([]);
    previous.current.key = "";
    focusOn("home");
  }
  useEffect(() => {
    document.querySelector(".desk .sidebar main")?.scrollTo(0, 0);
  }, [tab, slug]);
  function openPanel(name) {
    select(name);
    focusOn(
      {
        Payments: "business",
        Blocks: d.blocks?.[0] ? "block-" + d.blocks[0].id : "contact",
        Contact: "contact",
        Sections: "expertise",
        "App & gallery": "projects",
      }[name] || "home",
    );
    document.querySelector(".desk main")?.scrollTo(0, 0);
  }
  const guard = useRef(false);
  async function task(fn) {
    if (guard.current) return;
    guard.current = true;
    lock(true);
    say("");
    try {
      await fn();
    } catch (e) {
      say(e.message);
    } finally {
      guard.current = false;
      lock(false);
    }
  }
  function edit(key, v) {
    patch({ [key]: v, ...(key === "portrait" && d.scene && v ? {artwork:"Photo"} : {}) });
    if (["title", "about", "more"].includes(key)) focusOn("about");
    else if (key === "equipment") focusOn("equipment");
    else if (key === "experience") focusOn("experience");
    else if (key === "services") focusOn("expertise");
    else if (tab === "Profile") focusOn("home");
    else if (tab === "Contact") focusOn("contact");
    else if (tab === "App & gallery") focusOn("projects");
    mark(true);
    say("Unsaved changes");
  }
  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useEffect(() => {
    if (!auto || !dirty || !token || busy || creating) return;
    const timer = setTimeout(() => {
      if (guard.current || latest.current !== d) return;
      guard.current = true;
      lock("autosave");
      save(true)
        .catch((e) => {
          autosave(false);
          say("Autosave paused. " + e.message);
        })
        .finally(() => {
          guard.current = false;
          lock(false);
        });
    }, 4500);
    return () => clearTimeout(timer);
  }, [auto, dirty, token, busy, creating, d, slug, version]);
  const rows = (t, s) =>
    api("history?select=rev,saved&slug=eq." + s + "&order=saved.desc", t);
  function editable(site, body) {
    if (site === "netash") return { ...original, ...body };
    return {
      email: "",
      chat: "",
      phone: "",
      address: "",
      hours: "",
      map: "",
      ...body,
    };
  }
  async function load(t, s) {
    const [draft, h, live] = await Promise.all([
      api("drafts?slug=eq." + s, t),
      rows(t, s),
      api("live?slug=eq." + s, t),
    ]);
    const body = draft[0]?.body || live[0]?.body;
    if (!body && s !== "netash") throw Error("No saved site found");
    const hydrated = await expand(body, s, t);
    resetTrail();
    active(true);
    choose(s);
    setPublicSlug(live.length ? s : "");
    rev(draft[0]?.rev || null);
    set(editable(s, hydrated));
    versions(h);
    mark(false);
    select("Profile");
    create(false);
    say(draft.length ? "Draft loaded" : "Ready to edit");
  }
  async function sign(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    showPassword(false);
    await task(async () => {
      const credentials = Object.fromEntries(form);
      credentials.email = credentials.email.trim().toLowerCase();
      const { access_token: t, user } = await api(
        "/auth/v1/token?grant_type=password",
        null,
        credentials,
      );
      await enter(t, user);
    });
  }
  async function enter(t, user) {
    const [membership] = await api("access?select=account,is_super", t);
    const isOwner = !!membership;
    if (!isOwner) await api("/rest/v1/rpc/studio_claim", t, {});
    const [drafts, projects] = await Promise.all([
      api("drafts?select=slug&order=slug", t),
      isOwner ? [] : api("/rest/v1/rpc/studio_portal", t, {
        site: null, ticket: null, note: null,
      }),
      isOwner ? refreshQueue(t) : null,
    ]);
    const assigned = drafts.map(x => x.slug);
    if (!isOwner && !assigned.length && !projects?.length)
      throw Error(
        "No project assigned to this email. Ask Edwin for an invitation.",
      );
    const publisher = membership?.is_super === true &&
      (await api("/rest/v1/rpc/studio_can_publish", t, {}).catch(() => false)) === true;
    setFounder(publisher);
    setProof(null);
    approve(null);
    const params = new URLSearchParams(location.search);
    const returning = params.get("payment")==="return" && params.get("site");
    window.history.replaceState(null, "", isOwner ? "/admin" : "/client");
    document.title = isOwner ? "NETASH Studio" : "NETASH Client Portal";
    list(assigned);
    shared(projects || []);
    manage(isOwner);
    identify(isOwner ? user?.id || "" : "");
    account(user?.email || "");
    remember(t);
    login(t);
    board(true);
    if (returning && assigned.includes(returning)) {
      await load(t, returning);
      select("M-Pesa");
      board(false);
      say("Welcome back. Check the invoice for your payment status.");
    }
  }
  useEffect(() => {
    if (initial || magic) remember(null);
    if(googleCode){
      remember(null);
      task(async()=>{
        const result=await finishGoogle(googleCode);
        await enter(result.access_token,result.user);
      }).finally(()=>restoringNow(false));
      return;
    }
    const saved = magic || resume;
    if (!saved) return;
    task(async () => {
      const user = await api("/auth/v1/user", saved);
      if (!user?.id) throw Error("Please sign in again.");
      await enter(saved, user);
    }).finally(() => restoringNow(false));
  }, [magic, resume, initial]);
  useEffect(() => {
    if (
      !token ||
      home ||
      preview ||
      creating ||
      templates ||
      reviewer ||
      ticket ||
      !loaded
    )
      return;
    function shortcut(e) {
      if (
        e.defaultPrevented ||
        e.altKey ||
        e.isComposing ||
        document.querySelector("dialog[open]")
      )
        return;
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "s" &&
        !e.shiftKey
      ) {
        e.preventDefault();
        if (!busy && !e.repeat) task(save);
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  });
  useEffect(() => {
    if (!preview) return;
    const dismiss = (e) => {
      if (e.key === "Escape" && !document.querySelector("dialog[open]"))
        show(false);
    };
    window.addEventListener("keydown", dismiss);
    return () => window.removeEventListener("keydown", dismiss);
  }, [preview]);
  if ((ticket && token) || reviewer)
    return (
      <Review
        token={token}
        ticket={ticket}
        {...reviewer}
        back={reviewer ? () => review(null) : () => location.replace("/client")}
      />
    );
  function exit() {
    if (!leave()) return;
    mark(false);
    remember(null);
    login("");
    api("/auth/v1/logout?scope=local", token, {})
      .catch(() => {})
      .finally(() => location.replace(manager ? "/admin" : "/client"));
  }
  function enterSite(id, action) {
    // The owner can browse without opening a project or disturbing a draft.
    if (manager && action === "templates") {
      browse(true);
      return;
    }
    task(async () => {
      if (
        action === "review" ||
        !loaded ||
        slug !== id ||
        (!dirty &&
          version &&
          pending.some((x) => x.slug === id && x.rev !== version))
      ) {
        if (!leave()) return;
        await load(token, id);
      }
      if (action === "new") create(true);
      else create(false);
      if (action === "templates") {
        browse(true);
        return;
      }
      if (action === "clone") browse("clone");
      if (["Hosting", "Clients"].includes(action)) select(action);
      else select("Profile");
      say(action === "review" ? "Open Review & publish to inspect the exact public copy." : "");
      board(false);
    });
  }
  if (recovery)
    return (
      <Recovery
        client={clientPage}
        initial={recovery}
        email={recovery.email || ""}
        back={() => {
          recover(null);
          say("");
        }}
      />
    );
  if (restoring)
    return <main className="st gate entry" role="status">Opening Studio…</main>;
  if (!token)
    return (
      <main className={"st gate entry studio-login " + (clientPage ? "client-entry" : "")}>
        <div className="entry-box">
          <LoginArt client={clientPage}/>
          <form className="access-form" aria-busy={!!busy} onSubmit={sign} aria-labelledby="access-title">
            <h1 id="access-title">Welcome back<span>.</span></h1>
            <p>{clientPage ? "Sign in to edit and review your website." : "Sign in to manage Studio projects."}</p>
            {googleReady && <button type="button" className="google-start" disabled={!!busy} onClick={()=>task(startGoogle)}>Continue with Google</button>}
            <label htmlFor="studio-email">Email address</label>
            <div className="access-field">
              <FiMail aria-hidden="true"/>
              <input id="studio-email" type="email" required autoComplete="username" name="email"
                autoCapitalize="none" spellCheck={false} placeholder="you@example.com" />
              <span className="mail-ok" aria-hidden="true">✓</span>
            </div>
            <div className="access-row">
              <label htmlFor="studio-password">Password</label>
              <button type="button" disabled={!!busy}
                onClick={(e) => {showPassword(false); recover({email:e.currentTarget.form.elements.email.value})}}>
                Forgot password?
              </button>
            </div>
            <div className="access-field">
              <FiLock aria-hidden="true"/>
              <input id="studio-password" type={reveal ? "text" : "password"} autoComplete="current-password"
                required name="password" placeholder="Enter your password"
                onKeyUp={e=>setCaps(e.getModifierState("CapsLock"))}
                onBlur={()=>setCaps(false)}/>
              <button type="button" className="access-eye" aria-controls="studio-password"
                aria-label={reveal ? "Hide password" : "Show password"}
                title={reveal ? "Hide password" : "Show password"}
                onMouseDown={e=>e.preventDefault()} onClick={()=>showPassword(v=>!v)}>
                {reveal ? <FiEyeOff aria-hidden="true"/> : <FiEye aria-hidden="true"/>}
              </button>
            </div>
            {caps && <small role="status">Caps Lock is on</small>}
            <button type="submit" disabled={!!busy} className="go">
              {busy ? "Signing in…" : <>{clientPage ? "Sign in as client" : "Sign in as admin"} <FiArrowRight aria-hidden="true"/></>}
            </button>
            <p role="status">{msg}</p>
            <a className="portal-switch" href={clientPage ? "/admin" : "/client"}>
              {clientPage ? "Admin sign-in" : "Client sign-in"} <FiArrowRight aria-hidden="true"/>
            </a>
            <details className="studio-terms">
              <summary>Terms and Conditions</summary>
              <p>Use your own account and work only on projects assigned to you. Keep sign-in codes and private client information confidential.</p>
              <p>Upload content you have permission to use. Review the latest draft before submitting it for publication. Published content can be viewed publicly.</p>
              <p>Check prices and renewal dates before ordering hosting or a domain. Contact your NETASH administrator about access, billing or suspected misuse.</p>
            </details>
            {clientPage && <aside>First visit? Open your invitation email to set a password.</aside>}
          </form>
        </div>
      </main>
    );
  if (preview)
    return (
      <div
        onClickCapture={(e) => {
          const a = e.target.closest("a[data-page]");
          if (a) {
            e.preventDefault();
            setPage(a.dataset.page);
            window.scrollTo(0, 0);
          }
        }}
      >
        <div className="st ribbon">
          <button onClick={() => show(false)}>← Edit draft</button> Preview ·{" "}
          {slug}{" "}
          {founder && proof && proof.draft === d && proof.slug === slug && proof.rev === version && !dirty && (
            <button
              className="go"
              onClick={() => {
                approve(proof);
                show(false);
                say("Review complete. Confirm publication to approve this exact version.");
              }}
            >
              Finish review
            </button>
          )}
        </div>
        {proof?.document.demo && <div className="st tip">Check visible details in text and photos. Imported pages can still reference external images and styles.</div>}
        <PublicSite data={proof?.expanded ?? d} slug={slug} previewPage={page} />
      </div>
    );
  async function save(automatic = false) {
    const packed = await storePhotos(d, slug, token);
    if (new Blob([JSON.stringify(packed)]).size > 2350000)
      throw Error(
        "Draft exceeds 2.35 MB. Use smaller images or HTTPS image URLs.",
      );
    const fresh = crypto.randomUUID();
    const saved = await api(
      "drafts" + (version ? "?slug=eq." + slug + "&rev=eq." + version : ""),
      token,
      { slug, body: packed, rev: fresh },
      version ? "PATCH" : "POST",
    );
    if (!saved.length)
      throw Error("Edited elsewhere. Export your copy before reloading.");
    rev(saved[0].rev || fresh);
    if (latest.current === d) mark(false);
    list([...new Set([...sites, slug])]);
    say(
      latest.current !== d
        ? "Unsaved changes"
        : automatic
          ? "Autosaved privately"
          : "Private draft saved",
    );
    return saved[0].rev || fresh;
  }
  async function submit() {
    const expected = dirty ? await save() : version;
    await api("/rest/v1/rpc/studio_submit", token, { site: slug, expected });
    openPanel("Hosting");
    say("Submitted to Edwin for review. The public site is unchanged.");
  }
  async function publish() {
    if (!founder) throw Error("Only the designated owner can publish.");
    if (!confirmed) {
      const expected = dirty || !version ? await save() : version;
      const preview = await api("/rest/v1/rpc/studio_publication_preview", token, {site:slug, expected});
      if (preview?.state === "resubmit") throw Error("Ask the client to submit the latest draft before you review it.");
      if (preview?.state !== "ready" || !preview.document) throw Error("This version changed. Reload the project.");
      const expanded = await expand(preview.document, slug, token);
      if (latest.current !== d) throw Error("The draft changed. Review it again.");
      approve(null);
      setProof({draft:d, slug, rev:expected, document:preview.document, expanded});
      setPage("");
      show(true);
      window.scrollTo(0, 0);
      return;
    }
    const payload = checked.document;
    const error = validateSite(payload);
    if (error) throw Error(error);
    if (
      !payload.first?.trim() ||
      (!payload.demo && !payload.email?.match(/^[^@\s]+@[^@\s]+\.[^@\s]+$/))
    )
      throw Error("Enter a name and a valid contact email.");
    if (
      [
        payload.chat,
        payload.github,
        payload.testFlight,
        payload.notes,
        payload.url,
        ...(payload.social || []).map((x) => x[1]),
        ...(payload.extra || []).map((x) => x[2]),
      ].some((x) => x && !safe(x))
    )
      throw Error("Use full HTTPS links.");
    if (
      slug === "netash" &&
      (!safe(payload.url) || !/^([a-f0-9]{64})$/i.test(payload.sha256))
    )
      throw Error("Check APK link and SHA-256.");
    if (
      !confirm(
        "Publish " +
          (d.demo ? "a PUBLIC DEMO" : "all pages") +
          " at " +
          location.origin +
          pathFor(slug) +
          "?\n" +
          (d.demo
            ? "Contact and ordering controls are disabled. Text and photos will be public."
            : "Check the contact and payment details before continuing."),
      )
    )
      return;
    return (async () => {
      const expected = checked.rev;
      if (
        !(await api("/rest/v1/rpc/studio_release", token, {
          site: slug,
          expected,
          document: payload,
        }))
      ) {
        approve(null);
        throw Error("Draft changed. Reload the project and preview again.");
      }
      setProof(null);
      queue(pending.filter((x) => x.slug !== slug));
      approve(null);
      setPublicSlug(slug);
      openPanel("Hosting");
      say("Published at https://netash.co.ke" + pathFor(slug));
      versions(await rows(token, slug));
    })();
  }
  const leave = () => !dirty || confirm("Discard unsaved edits?");
  const controls = (arr, i, update, remove = true) => (
    <div className="tools">
      <button disabled={!i} onClick={() => update(move(arr, i, i - 1))}>
        ↑ Up
      </button>
      <button
        disabled={i === arr.length - 1}
        onClick={() => update(move(arr, i, i + 1))}
      >
        ↓ Down
      </button>
      {remove && (
        <button onClick={() => update(arr.filter((_, j) => j !== i))}>
          Remove
        </button>
      )}
    </div>
  );
  function field(k) {
    const v = d[k];
    if (v === undefined) return null;
    const title = names[k] || k[0].toUpperCase() + k.slice(1);
    const change = (x) => edit(k, x);
    const bind = { value: v, onChange: (e) => change(e.target.value) };
    if (k === "order")
      return (
        <div key={k}>
          <h3>Section order</h3>
          {v.map((x, i) => (
            <div className="line" key={x}>
              <label>
                <input
                  type="checkbox"
                  checked={!d.hidden.includes(x)}
                  onChange={(e) =>
                    edit(
                      "hidden",
                      e.target.checked
                        ? d.hidden.filter((y) => x !== y)
                        : [...d.hidden, x],
                    )
                  }
                />
                {x}
              </label>
              {controls(v, i, change, false)}
            </div>
          ))}
        </div>
      );
    if (labels[k]) {
      const fixed = ["equipment", "captures"].includes(k);
      return (
        <div key={k}>
          <h3>{title}</h3>
          {v.map((row, i) => (
            <details key={i}>
              <summary>{row[0] || "New item"}</summary>
              {labels[k].map((n, j) => {
                const update = (x) => {
                  const a = structuredClone(v);
                  a[i][j] = x;
                  change(a);
                };
                return !n ? null : n === "Image" ? (
                  <Picture key={j} value={row[j]} onChange={update} />
                ) : (
                  <label key={j}>
                    {n}
                    <textarea
                      rows={j === 1 || n === "Description" ? 3 : 1}
                      value={row[j]}
                      onChange={(e) => update(e.target.value)}
                    />
                  </label>
                );
              })}
              {k === "captures" && (
                <Picture
                  value={d.photos[i]}
                  onChange={(x) =>
                    edit(
                      "photos",
                      d.photos.map((p, j) => (i === j ? x : p)),
                    )
                  }
                />
              )}
              {!fixed && controls(v, i, change)}
            </details>
          ))}
          {!fixed && (
            <button onClick={() => change([...v, labels[k].map(() => "")])}>
              + Add item
            </button>
          )}
        </div>
      );
    }
    if (k === "portrait" && d.art)
      return (
        <div key={k}>
          <h3>{title}</h3>
          <Picture value={v} onChange={change} />
          <button onClick={() => edit("art", false)}>
            Remove illustration
          </button>
        </div>
      );
    if (k === "portrait")
      return (
        <div key={k}>
          <h3>{title}</h3>
          <Picture value={v} onChange={change} />
        </div>
      );
    return (
      <label key={k}>
        {title}
        {typeof v === "boolean" ? (
          <input
            type="checkbox"
            checked={v}
            onChange={(e) => change(e.target.checked)}
          />
        ) : k === "font" ? (
          <select {...bind}>
            {["System", "Georgia", "Arial", "monospace"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        ) : typeof v === "number" ? (
          <input
            type="range"
            min={k === "speed" ? 0.2 : 12}
            max={k === "speed" ? 3 : 36}
            step={k === "speed" ? 0.1 : 1}
            value={v}
            onChange={(e) => change(+e.target.value)}
          />
        ) : rich.includes(k) ? (
          <textarea rows={4} {...bind} />
        ) : (
          <input
            type={
              ["accent", "background", "rain"].includes(k) ? "color" : "text"
            }
            {...bind}
          />
        )}
      </label>
    );
  }
  const starter = templates && (
    <Starter
      token={token}
      assigned={manager ? null : slug}
      readImage={readImage}
      close={() => {
        browse(false);
        if (templates !== "clone") {
          say("");
          board(true);
        }
      }}
      busy={!!busy}
      sites={["netash", slug, ...sites]}
      apply={(draft, s) => {
        if (!manager) {
          if (
            busy ||
            slug === "netash" ||
            !confirm(
              "Try this design in your assigned project? This replaces your current draft content. Autosave will pause. Undo to cancel before saving.",
            )
          )
            return;
          const next = {
            ...draft,
            projectName: d.projectName,
            domainRequest: d.domainRequest,
          };
          autosave(false);
          patch(next);
          set(next);
          browse(false);
          board(false);
          select("Profile");
          say("Demo draft · Undo to cancel or Save draft to keep");
          return;
        }
        if (!leave() || busy) return;
        resetTrail();
        active(true);
        setPublicSlug("");
        board(false);
        choose(s);
        rev(null);
        set(draft);
        mark(true);
        versions([]);
        select("Profile");
        create(false);
        browse(false);
        say(
          "New private draft · review the imported or sample content",
        );
      }}
    />
  );
  if (home)
    return (
      <div className={"st desk shell homeboard " + look}>
        <Dashboard
          {...{
            manager, founder,
            sites,
            reviews,
            pending,
            token,
            lookControl,
            busy: !!busy,
            msg,
            email,
            exit,
          }}
          unsaved={dirty ? slug : null}
          enter={enterSite}
          refresh={() => task(() => enter(token, { email, id: owner }))}
          openReview={(site) => review({ token, sites: [site] })}
        />
        {starter}
      </div>
    );
  const panelItems = [
                  ...Object.keys(groups),
                  "Media",
                  ...(founder && slug !== "netash" ? ["Clients"] : []),
                  "Hosting", "M-Pesa",
                  ...(manager ? ["History"] : []),
                ]
                  .filter((x) =>
                    visual
                      ? [
                          "Profile",
                          "Search",
                          "Clients",
                          "Media",
                          "History",
                          "Hosting", "M-Pesa",
                        ].includes(x)
                      : slug === "netash" || x !== "App & gallery",
                  );
  return (
    <Library.Provider value={{ owner, readImage, slug, token, manager }}>
      <div className={"st desk shell " + look}>
        <div className="bar">
          <button
            disabled={!!busy}
            onClick={() => {
              say("");
              board(true);
            }}
          >
            ← Dashboard
          </button>
          {lookControl}
          <strong>
            {manager ? "NETASH Studio" : "Client portal"}{" "}
            <small className="owner-tag">
              {manager
                ? founder ? "Edwin Ashilaka · Publishing owner" : "Administrator · Draft editing"
                : "Client · Draft editor"}
            </small>
          </strong>
          {(manager || slug !== "netash") && (
            <button
              className="open-templates"
              disabled={!!busy}
              onClick={() => browse(true)}
            >
              Templates
            </button>
          )}
          <button disabled={!!busy} onClick={() => browse("clone")}>
            Clone Mode
          </button>
          {starter}
          <div className="trail">
            <button
              aria-pressed={auto}
              title="Save drafts privately after a pause"
              onClick={() => autosave(!auto)}
            >
              Auto{auto ? " ✓" : " off"}
            </button>
            <button
              disabled={busy || !past.length}
              onClick={() => travel(past, undoStack, redoStack)}
            >
              Undo
            </button>
            <button
              disabled={busy || !future.length}
              onClick={() => travel(future, redoStack, undoStack)}
            >
              Redo
            </button>
          </div>
          <button
            disabled={!!busy}
            onClick={exit}
          >
            Sign out
          </button>
        </div>
        <div className="frame" data-panel={tab}>
          <PanelRail tab={tab} openPanel={openPanel} items={panelItems} />
          <div className="sidebar">
            <aside>
              <select
                aria-label="Site"
                disabled={!!busy}
                value={slug}
                onChange={(e) => {
                  if (leave()) task(() => load(token, e.target.value));
                }}
              >
                {[
                  ...new Set([...(manager ? ["netash"] : []), ...sites, slug]),
                ].map((s) => (
                  <option key={s} value={s}>
                    {s}
                    {pending.some((x) => x.slug === s) ? " · Review" : ""}
                  </option>
                ))}
              </select>
              {manager ? (
                <button disabled={!!busy} onClick={() => create(!creating)}>
                  + New project
                </button>
              ) : (
                <strong>Draft editor</strong>
              )}
              {manager && creating && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget),
                      s = f.get("slug");
                    if (!siteName(s) || s === slug || sites.includes(s))
                      return say("Choose a unique, unreserved name with 2–49 letters or numbers and optional internal hyphens.");
                    if (f.get("kind") !== "Copy" && !leave()) return;
                    resetTrail();
                    choose(s);
                    rev(null);
                    const kind = f.get("kind");
                    const draft = client(kind === "Copy" ? "Business" : kind);
                    draft.projectName = f.get("projectName").trim() || s;
                    draft.layout =
                      {
                        Hotel: "Banner",
                        Portfolio: "Centred",
                        Marketing: "Reverse",
                        Restaurant: "Banner",
                      }[kind] || "Classic";
                    draft.blocks = [
                      makeBlock(
                        {
                          Hotel: "Rooms",
                          Marketplace: "Shop",
                          Restaurant: "Menu",
                          Portfolio: "Gallery",
                        }[kind] || "Feature",
                      ),
                    ];
                    if (kind === "Copy") {
                      const copy = publicCopy({ ...d, demo: true });
                      copy.email = "";
                      copy.chat = "";
                      copy.phone = "";
                      copy.address = "";
                      copy.hours = "";
                      copy.map = "";
                      copy.demo = true;
                      copy.projectName = draft.projectName;
                      set(copy);
                    } else {
                      draft.demo = f.has("demo");
                      set(f.has("sample") ? populate(draft) : draft);
                    }
                    mark(true);
                    versions([]);
                    select("Profile");
                    create(false);
                    say("Private until published");
                  }}
                >
                  <label>
                    Project name
                    <input
                      name="projectName"
                      maxLength={120}
                      placeholder="Lake Hotel website"
                    />
                  </label>
                  <label>
                    Website address · netash.co.ke/
                    <input
                      required
                      name="slug"
                      placeholder="lake-hotel"
                      pattern="[a-z0-9][a-z0-9\-]{1,48}"
                    />
                  </label>
                  <select
                    aria-label="Project type"
                    name="kind"
                    defaultValue="Hotel"
                  >
                    {slug !== "netash" && (
                      <option value="Copy">
                        Duplicate current site as a demo
                      </option>
                    )}
                    <option>Hotel</option>
                    <option>Portfolio</option>
                    <option>Marketplace</option>
                    <option>Restaurant</option>
                    <option>Marketing</option>
                    <option>Business</option>
                  </select>
                  <label>
                    <input type="checkbox" name="sample" />
                    Start with sample content (demo)
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      name="demo"
                      style={{ width: "auto", marginRight: 8 }}
                    />
                    Demo mode
                  </label>
                  <button disabled={!!busy}>Create draft</button>
                </form>
              )}
              <PanelMenu tab={tab} openPanel={openPanel} items={panelItems} />
              {(slug === "netash" || slug === publicSlug) && <LiveAddress slug={slug} live>
                Open public page <FiExternalLink />
              </LiveAddress>}
            </aside>
            <main key={slug} aria-label={tab+" panel"}>
              <h1 aria-live="polite">{tab==="Payments"?"Site payments":tab}</h1>
              {manager && tab === "Profile" && (
                <div className="tip">
                  <b>Review queue · {pending.length}</b>{" "}
                  <button
                    disabled={!!busy}
                    onClick={() => task(() => refreshQueue(token))}
                  >
                    Refresh queue
                  </button>
                  {pending.slice(0,visibleReviews).map((x) => (
                    <p key={x.slug}>
                      <button
                        disabled={!!busy}
                        onClick={() => {
                          if (leave()) task(() => load(token, x.slug));
                        }}
                      >
                        Load latest · {x.slug}
                      </button>{" "}
                      {x.slug === slug &&
                        (dirty || version !== x.rev
                          ? "Draft differs from submission"
                          : "Ready for preview")}
                    </p>
                  ))}
                  {pending.length>visibleReviews && <button onClick={()=>showReviews(n=>n+20)}>Show more reviews</button>}
                </div>
              )}
              {tab === "Search"  && (
                <p>
                  Changes the browser title and description after loading.
                  Social previews use the deployed HTML.
                </p>
              )}
              <fieldset disabled={busy === true}>
                {tab === "Clients" && founder && slug !== "netash" && (
                  <Clients
                    key={slug}
                    slug={slug}
                    token={token}
                    d={d}
                    saved={!!version}
                  />
                )}
                {(tab === "Hosting" || tab === "M-Pesa") && (
                  <Hosting key={slug} billing={tab==="M-Pesa"} openBilling={()=>openPanel("M-Pesa")}
                    dirty={dirty}
                    commit={()=>task(save)}
                    review={()=>task(manager?publish:submit)}
                    publisher={founder} approved={confirmed} publication={history[0]?.rev}
                    {...{ slug, token, d, manager, edit }}
                    saved={!!version}
                  />
                )}
                {tab === "Media" && <Media />}
                {tab === "Appearance" && slug === "netash" && (
                  <div className="tip">
                    <button
                      onClick={() => {
                        const next = { ...d };
                        for (const k of [
                          "accent",
                          "background",
                          "rain",
                          "font",
                          "light",
                          "speed",
                          "density",
                          "matrix",
                        ])
                          next[k] = original[k];
                        for (const k of ["layout", "gap", "radius", "design"])
                          delete next[k];
                        patch(next);
                        set(next);
                        say(
                          "Original style restored in draft. Undo to revert.",
                        );
                      }}
                    >
                      Reset original style and layout
                    </button>
                    <p>
                      Keep your writing and photos. Preview before publishing.
                    </p>
                  </div>
                )}
                {visual && tab === "Profile" && (
                  <Inspector
                    d={d}
                    patch={patch}
                    Picture={Picture}
                    selection={
                      selectedNode?.slug === slug ? selectedNode : null
                    }
                    setSelection={(v) => setNode({ ...v, slug })}
                  />
                )}
                {!visual && tab === "Profile" && (
                  <div className="tip">
                    <b>Try it on the canvas</b>
                    <p>
                      Tap text to rewrite it. Press Enter to apply or Esc to
                      cancel. Drop a photo on the cover or a card, or choose
                      Photo. Drag the handles to reorder sections and cards. On
                      a phone use the arrows. Use Blocks to add sections.
                    </p>
                    {slug !== "netash" && (
                      <>
                        <label>
                          <input
                            type="checkbox"
                            checked={!!d.demo}
                            onChange={(e) => patch({ demo: e.target.checked })}
                          />
                          Demo mode
                        </label>
                        {d.demo && (
                          <p>
                            Basket only. Contact, payment and order controls are
                            hidden. Publishing still creates a public link.
                          </p>
                        )}
                      </>
                    )}
                    <small>
                      {auto
                        ? "Private autosave after 5 seconds."
                        : "Autosave paused. Use Save draft."}
                    </small>
                  </div>
                )}
                {tab === "Appearance" && <Layout d={d} patch={patch} />}
                {tab === "Blocks" && (
                  <Additions
                    key={slug}
                    current={focus}
                    {...{ d, patch, focus: focusOn, Picture, readImage }}
                  />
                )}
                {tab === "Payments" && (
                  <Business {...{ d, patch, token, manager }} />
                )}
                {groups[tab] &&
                  !(visual && tab === "Profile") &&
                  groups[tab].split(" ").map(field)}
              </fieldset>
              {manager && tab === "History" && (
                <>
                  <p>
                    Restore a published version into the editor, then preview
                    and publish to roll back.
                  </p>
                  <button
                    onClick={() => {
                      const a = document.createElement("a");
                      a.download = slug + ".json";
                      a.href = URL.createObjectURL(
                        new Blob([JSON.stringify(d, null, 2)]),
                      );
                      a.click();
                      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
                    }}
                  >
                    Export draft
                  </button>
                  {slug === "netash" && (
                    <button
                      onClick={() => {
                        if (
                          confirm(
                            "Replace the entire draft including text and photos with the original portfolio?",
                          )
                        ) {
                          autosave(false);
                          patch(original);
                          set(original);
                          mark(true);
                          say("Original design loaded");
                        }
                      }}
                    >
                      Load original
                    </button>
                  )}
                  {history.map((h) => (
                    <div key={h.rev} className="line">
                      {new Date(h.saved).toLocaleString()}
                      <button
                        disabled={!!busy}
                        onClick={() => {
                          if (leave())
                            task(async () => {
                              const [snapshot] = await api(
                                "history?rev=eq." + h.rev,
                                token,
                              );
                              set(
                                editable(
                                  slug,
                                  await expand(snapshot.body, slug, token),
                                ),
                              );
                              mark(true);
                              autosave(false);
                              say("Version for review · Autosave paused");
                            });
                        }}
                      >
                        Restore
                      </button>
                    </div>
                  ))}
                  {founder && history.length > 0 && (
                    <button
                      disabled={!!busy}
                      onClick={() => {
                        if (
                          confirm(
                            "Remove publication? The root site falls back to the original portfolio.",
                          )
                        )
                          task(async () => {
                            await api(
                              "live?slug=eq." + slug,
                              token,
                              undefined,
                              "DELETE",
                            );
                            setPublicSlug("");
                            say("Publication removed");
                          });
                      }}
                    >
                      Unpublish
                    </button>
                  )}
                </>
              )}
            </main>
          </div>
          <Canvas
            {...{ d, slug, focus, tab, jump, patch, readImage }}
            chooseVisual={(v) => {
              select("Profile");
              setNode({ ...v, slug });
              document.querySelector(".desk main")?.scrollTo(0, 0);
            }}
          />
        </div>
        <div className="dock">
          <small className="meter">
            {Math.ceil(
              new Blob([JSON.stringify(compact(d, slug))]).size / 23500,
            )}
            % of page storage
          </small>
          <small role="status">
            {busy === "autosave"
              ? "Saving privately…"
              : busy
                ? "Working…"
                : msg}
          </small>
          <button
            disabled={!!busy}
            onClick={() => {
              setProof(null);
              setPage(
                d.blocks?.find((b) => "block-" + b.id === focus)?.page || "",
              );
              show(true);
              window.scrollTo(0, 0);
            }}
          >
            Preview
          </button>
          <button
            title="Save privately (Ctrl or ⌘ + S)"
            aria-keyshortcuts="Control+S Meta+S"
            disabled={!!busy}
            onClick={() => task(save)}
          >
            Save draft
          </button>
          <button
            className="go"
            disabled={!!busy || (manager && !founder)}
            onClick={() => task(manager ? publish : submit)}
          >
            {manager
              ? !founder ? "Owner approval required" : confirmed
                ? "Approve & publish ↗"
                : "Review & publish"
              : "Submit for review"}
          </button>
        </div>
      </div>
    </Library.Provider>
  );
}

