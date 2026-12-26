import "./field-release.css";
import HubPreview from "./HubPreview";
import { Blocks, PageLinks } from "./Blocks";
import { publishedAndroid } from "./publishedAndroid";
import { useState, useEffect, useLayoutEffect, useRef } from "react";
import MatrixBackground from "./MatrixBackground";
import EquipmentLab from "./EquipmentLab";
import "./App.css";
import StudioShowcase from "./StudioShowcase";

import { original, links } from "./data";
import { safe, photo } from "./store";
export default function App({ data = original }) {
  const [update, setUpdate] = useState(null);
  const d = { ...original, ...data },
    contact = d,
    // Published Studio documents can still contain a previous official link.
    official = [
      original.url,
      "https://github.com/CaLLmeeDdY/ashilaka-portfolio-/releases/download/v4.0.0-field.1/NETASH_OS-4.0.0-4000.apk",
      "https://github.com/CaLLmeeDdY/ashilaka-portfolio-/releases/download/v4.0.2-field.1/NETASH_OS-4.0.2-4002.apk",
    ].includes(d.url),
    fieldBuild = official ? update || original : d,
    betaRequest = original.chat + "?text=" + encodeURIComponent(
      "Hi Edwin, I'd like to request beta access to NETASH_OS for iPhone. Please let me know when testing opens."
    ),
    services = d.services,
    captures = [
      [
        "field-map",
        "Field Sites · Map preview",
        "Find the nearest saved site, see its straight-line distance and open driving directions in Google Maps. Bring local map layers for offline visits.",
        "/field-map.svg",
      ],
      [
        "field-reading",
        "GPS + Wi-Fi · Reading preview",
        "Save a location, connected Wi-Fi signal and field notes on the device. The pin marks where you took the reading.",
        "/field-reading.svg",
      ],
      ...(d.captures || []).map(([file, name, detail], i) => [
        file,
        file === "workspace" && name === "Field Sites"
          ? "Field Sites · Sign-in"
          : name,
        detail,
        photo(d.photos?.[i]) ||
          (file === "workspace"
            ? "/netash-showcase/workspace.jpg"
            : "/netash-showcase/netash-showcase/" + file + ".webp"),
      ]),
    ];
  const visible = (k) => !d.hidden.includes(k);
  function Arrow({ up = false }) {
    return (
      <svg
        viewBox="0 0 24 24"
        width="19"
        height="19"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <path
          transform={up ? "rotate(-45 12 12)" : undefined}
          d="M3 12h17m-7-7 7 7-7 7"
        />
      </svg>
    );
  }
  function Logo() {
    return (
      <a className="logo" href="#home" aria-label="NETASH home">
        <svg viewBox="0 0 38 36" width="34" height="32" aria-hidden="true">
          <path
            fill="currentColor"
            d="M0 31 9 5h6l8 15 5-15h8l-9 26h-6l-8-15-5 15Z"
          />
        </svg>
        NETASH
      </a>
    );
  }
  // Preserve the DOM nodes enhanced below when the Android feed resolves.
  function renderHeader() {
    return (
      <header>
        <div className="wrap top">
          <Logo />
          <nav id="links" aria-label="Portfolio">
            {links
              .filter((l) => visible(l.toLowerCase()))
              .sort(
                (a, b) =>
                  d.order.indexOf(a.toLowerCase()) -
                  d.order.indexOf(b.toLowerCase()),
              )
              .map((l) => (
                <a key={l} href={"#" + l.toLowerCase()}>
                  {l}
                </a>
              ))}
          </nav>
          <div className="utilities">
            <button
              className="theme"
              type="button"
              aria-label="Use light theme"
            >
              <svg
                width="21"
                height="21"
                viewBox="0 0 24 24"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              >
                <g className="sun">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2" />
                </g>
                <path
                  className="moon"
                  d="M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z"
                />
              </svg>
            </button>
            <a className="connect" href="#contact">
              Contact <Arrow up />
            </a>
            <button
              className="menu"
              aria-expanded="false"
              aria-controls="links"
              aria-label="Open navigation"
            >
              <i />
              <i />
            </button>
          </div>
        </div>
      </header>
    );
  }
  function renderHero() {
    return (
      <section className="hero wrap" id="home">
        <div className="headline">
          <p className="eyebrow">
            <span className="signal" /> {d.location} <span className="time" />
          </p>
          <h1>
            {d.first}
            <br />
            {d.last}
            <span>.</span>
          </h1>
          <p className="role" data-edit="role">
            {d.role}
          </p>
          <p className="intro" data-edit="intro">
            {d.intro}
          </p>
          <div className="actions">
            <a
              href={visible("projects") ? "#projects" : "#contact"}
              className="primary"
            >
              View projects <Arrow />
            </a>
            <a
              hidden={!visible("expertise")}
              href="#expertise"
              className="plain"
            >
              My services <Arrow up />
            </a>
            {/^https:\/\/wa\.me\/\d+\/?$/i.test(d.chat || "") && (
              <a className="plain" href="#contact">
                Get a quote <Arrow up />
              </a>
            )}
          </div>
        </div>
        <figure className="portrait">
          <div className="orb" aria-hidden="true" />
          <svg className="orbit" viewBox="0 0 500 500" aria-hidden="true">
            <circle
              cx="250"
              cy="250"
              r="241"
              strokeDasharray="1 8"
              strokeWidth="6"
            />
            <circle cx="250" cy="250" r="226" strokeWidth=".6" />
            <path d="M9 250h22m438 0h22M250 9v22m0 438v22" />
            <circle cx="410" cy="90" r="5" fill="currentColor" />
          </svg>
          <img
            src={photo(d.portrait)}
            width="1024"
            height="1536"
            alt={d.first + " " + d.last}
            fetchPriority="high"
          />
        </figure>
      </section>
    );
  }
  function renderProject() {
    return (
      <section id="projects" className="section wrap">
        <div className="work-index">
          <p className="eyebrow">01 / Selected work</p>
          <a href="#studio">Website studio ↓</a>
          <a href="#netash-os">Android app ↓</a>
          <a href="#technician-hub">Technician Hub ↓</a>
        </div>
        <StudioShowcase chat={d.chat} />
        <div id="netash-os" className="project">
          <div className="project-intro">
            <p className="eyebrow">Android / Field diagnostics</p>
            <h2>
              NETASH<span>_</span>OS
            </h2>
            <p>{d.work}</p>
            <p className="hub-copy">{d.hub}</p>
            <div className="field-entry">
              <a className="field-get" href="#android-release">Get the Android app <span aria-hidden="true">↓</span></a>
              <a href="#technician-hub">Take the Hub tour</a>
              <a href="/field-guide.html">Use field tools online</a>
            </div>
          </div>
          <div className="screens">
            <div className="gallery-bar">
              <button className="prev-shot" aria-label="Previous screenshot">
                ←
              </button>
              <span aria-live="polite" className="shot-title">
                01 / {String(captures.length).padStart(2, "0")} ·{" "}
                {captures[0][1]}
              </span>
              <button className="next-shot" aria-label="Next screenshot">
                →
              </button>
            </div>
            <div className="handset">
              {captures.map(([file, name, , src], i) => (
                <button
                  key={file}
                  className="capture"
                  hidden={i !== 0}
                  aria-label={"Enlarge " + name}
                >
                  <img
                    src={src}
                    alt={"NETASH_OS " + name}
                    width="738"
                    height="1600"
                    loading="lazy"
                    draggable="false"
                  />
                </button>
              ))}
            </div>
            <button className="open-shot">⤢ &nbsp; Enlarge screenshot</button>
            <small>
              Map and reading previews use sample data. Screenshots include
              earlier Android builds.
            </small>
            <dialog aria-label="Screenshot viewer">
              <div className="viewer-bar">
                <button className="prev-shot" aria-label="Previous image">
                  ←
                </button>
                <span className="shot-title" aria-live="polite"></span>
                <button className="next-shot" aria-label="Next image">
                  →
                </button>
                <button className="zoom-shot" aria-pressed="false">
                  Zoom in
                </button>
                <button className="close" aria-label="Close screenshot">
                  ×
                </button>
              </div>
              <div className="shot-scroll" tabIndex="0">
                <img alt="" />
              </div>
            </dialog>
          </div>
          <div
            className="picker"
            role="group"
            aria-label="Explore app features"
          >
            {captures.map(([file, name, detail], i) => (
              <button key={file} aria-pressed={i === 0}>
                <span>{name}</span>
                <small>{detail}</small>
              </button>
            ))}
          </div>
          <div className="download" id="android-release">
            <h3>NETASH_OS for Android</h3>
            <p className="version" aria-live="polite">{fieldBuild.version}</p>
            {official && update && <p>New in 4.1.1 · English and Kiswahili field checks, fibre loss, optical levels and site handover. Back up your records before updating. Sign in to use the app.</p>}
            {official && <p>For update alerts, open the bell in NETASH_OS, enable Android update alerts and allow notifications. Tap Check now to refresh.</p>}
            <a href="/netash-notices.html">Privacy, terms &amp; account deletion</a>
            {official && (
              <ol className="visit-steps">
                <li><strong>Check the connection</strong><span>Run a speed test and compare latency before and after a repair.</span></li>
                <li><strong>Record the installation</strong><span>Open Technician’s Hub and choose Field Sites to save a hotspot or home connection.</span></li>
                <li><strong>Stay up to date</strong><span>Use the bell to check your installed version and manage Android update alerts.</span></li>
              </ol>
            )}
            <div className="actions">
              <a className="primary" href={safe(fieldBuild.url)}>
                {fieldBuild.button} <span aria-hidden="true">↓</span>
              </a>
              <a
                className="plain"
                style={{
                  border: "1px solid currentColor",
                  borderRadius: 24,
                  padding: "0 16px",
                  minHeight: 46,
                }}
                href={betaRequest}
              >
                iOS · Request beta access <Arrow up />
              </a>
            </div>
            <p style={{ fontSize: 14, lineHeight: 1.55, margin: "12px 0 4px" }}>
              The iPhone version is still in testing. Send your request to Edwin on WhatsApp.
            </p>
            <details className="field-guide">
              <summary>How I use Field Sites on a visit</summary>
              <p>
                <b>Before leaving</b> · I open device sites and choose local
                mapping when coverage is uncertain. I can load a raster MBTiles
                map or a GeoJSON outline.
              </p>
              <p>
                <b>On site</b> · I save a reading in each room with GPS, Wi-Fi
                signal and notes. Speed and ping tests help me check whether the
                problem is coverage or delay.
              </p>
              <p>
                <b>On the next visit</b> · I search the notes, find the nearest
                pin and compare readings. Directions open in Google Maps and may
                need internet access.
              </p>
              <p>
                <b>Account tools</b> · The account workspace supports manual
                backup and restore. Technician Hub lets technicians opt into the
                directory.
              </p>
            </details>
            <div className="field-links">
              {!fieldBuild && (
                <a href={"mailto:" + contact.email + "?subject=NETASH_OS%20Android%20v4"}>
                  Request Android v4 <Arrow up />
                </a>
              )}
              <a
                href={
                  "mailto:" +
                  contact.email +
                  "?subject=NETASH_OS%20v4%20release%20details&body=Please%20send%20me%20the%20NETASH_OS%20v4%20release%20details."
                }
              >
                Email for release details <Arrow up />
              </a>
              <a href={safe(fieldBuild.notes)}>
                GitHub release notes <Arrow up />
              </a>
            </div>
            <details>
              <summary>Installation &amp; file verification</summary>
              <p>
                Back up your data before updating. Compare the APK’s SHA-256
                with the value below. Use only on networks you’re authorized to
                test.
              </p>
              <code>
                {fieldBuild
                  ? fieldBuild.sha256
                  : "a9418c3662a3120d424dcd0302f16613234c2d137d7efc37f4044775beb941f0"}
              </code>
              <p>
                Open the APK on Android. If you enable installation from your
                browser, turn that permission off again afterward.
              </p>
            </details>
            <a
              className="utility"
              href={
                "mailto:" +
                contact.email +
                "?subject=NETASH_OS%20field%20feedback&body=App%20version%3A%20%0APhone%20and%20OS%3A%20%0AWhat%20I%20tried%3A%20%0AWhat%20happened%3A%20%0APlease%20remove%20private%20network%20and%20site%20details."
              }
            >
              Send testing feedback <Arrow up />
            </a>
            <br />
            <a
              className="utility"
              href={safe(contact.github + "/NETASH-UTILITY")}
            >
              View the web utility on GitHub <Arrow up />
            </a>
          </div>
        </div>
        <aside className="field-desk">
          <div><p className="eyebrow">Field tools / English + Kiswahili</p>
          <h2>Before you leave the site</h2>
          <p>Check the light level, measure fibre loss and copy a six‑point handover for your team. Open the guide in your browser without installing the app.</p></div>
          <a href="/field-guide.html">Open field guide →</a>
        </aside>
        <HubPreview release={official ? fieldBuild : null} />
      </section>
    );
  }
  function Services() {
    return (
      <section id="expertise" className="section wrap split">
        <div>
          <p className="eyebrow">03 / Expertise</p>
          <h2>
            Services<span>.</span>
          </h2>
          <p>{d.serviceIntro}</p>
        </div>
        <div className="services">
          {services.map(([name, copy], i) => (
            <details key={name} name="service">
              <summary>
                <span>0{i + 1}</span>
                {name}
              </summary>
              <p>{copy}</p>
              {visible("projects") && /web development/i.test(name) && (
                <a className="plain" href="#studio">
                  Try NETASH Studio <Arrow up />
                </a>
              )}
            </details>
          ))}
        </div>
      </section>
    );
  }
  function Field() {
    return (
      <section id="experience" className="section wrap">
        <p className="eyebrow">04 / Experience</p>
        <h2>
          In the field<span>.</span>
        </h2>
        <div className="work">
          {d.experience.map(([t, p], i) => (
            <article key={i}>
              <h3>{t}</h3>
              <p>{p}</p>
            </article>
          ))}
        </div>
      </section>
    );
  }
  function About() {
    return (
      <section id="about" className="section wrap split">
        <div>
          <p className="eyebrow">05 / About me</p>
          <h2>
            {d.title}
            <span>.</span>
          </h2>
        </div>
        <div>
          <p data-edit="about">{d.about}</p>
          <p data-edit="more">{d.more}</p>
          <details hidden={d.hidden.length > 0} className="guide">
            <summary>
              <img
                src="/technician-avatar.png"
                width="52"
                height="52"
                alt=""
                loading="lazy"
              />
              Explore with NETASH
            </summary>
            <div>
              <a href="#projects">App &amp; downloads</a>
              <a href="#equipment">Hardware Lab</a>
              <a href="#expertise">Consultancy</a>
              <a href="#contact">Get in touch</a>
            </div>
          </details>
        </div>
      </section>
    );
  }
  function Contact() {
    const quote = /^https:\/\/wa\.me\/\d+\/?$/i.test(d.chat || "");
    const options = [
      ["Business website", "a website for my business"],
      ["Portfolio", "a personal portfolio"],
      ["Networking", "network installation or support"],
    ];
    return (
      <section id="contact" className="section wrap">
        <p className="eyebrow">06 / Contact</p>
        <h2>
          {d.hello}
          <span>.</span>
        </h2>
        <p>{d.invite}</p>
        {quote && (
          <div className="quote-links">
            <h3>What do you need a quote for?</h3>
            <div>
              {options.map(([name, service]) => (
                <a
                  key={name}
                  target="_blank"
                  rel="noopener noreferrer"
                  href={
                    d.chat +
                    "?text=" +
                    encodeURIComponent(
                      "Hi Edwin, I found you on NETASH. Could you quote me for " +
                        service +
                        "?",
                    )
                  }
                  aria-label={"Get a WhatsApp quote for " + service}
                >
                  {name} <Arrow up />
                </a>
              ))}
            </div>
            <p>
              Choose a service to open WhatsApp. You can edit the message before
              sending.
            </p>
          </div>
        )}
        <div className="actions">
          <a className="primary" href={safe(d.chat)}>
            WhatsApp <Arrow up />
          </a>
          <a className="plain" href={"mailto:" + contact.email}>
            {contact.email} <Arrow up />
          </a>
        </div>
      </section>
    );
  }

  useEffect(() => {
    if (!official) return;
    const controller = new AbortController();
    fetch("/api/android-updates", {signal: controller.signal, credentials: "omit"})
      .then(response => response.ok ? response.json() : null)
      .then(feed => {
        const found = publishedAndroid(feed);
        if (found && !controller.signal.aborted) setUpdate(found);
      })
      .catch(() => { /* Keep the last bundled release available. */ });
    return () => controller.abort();
  }, [official]);
  const ref = useRef(null);
  useLayoutEffect(() => enhance(ref.current, d.light), [data]);
  useEffect(() => {
    if (
      window === parent &&
      ["#studio", "#netash-os", "#projects","#technician-hub"].includes(location.hash)
    )
      ref.current
        ?.querySelector(location.hash)
        ?.scrollIntoView({ block: "start", behavior: "instant" });
  }, []);
  return (
    <div
      ref={ref}
      className={"portfolio netash-profile dark layout-" + (d.layout || "Classic")}
      style={{
        "--custom": d.accent,
        "--curve": (d.radius ?? 16) + "px",
        "--gap": d.gap ? d.gap + "px" : undefined,
        "--base": d.background,
        fontFamily: d.font === "System" ? undefined : d.font,
      }}
    >
      <a className="skip" href="#home">
        Skip to content
      </a>
      {d.matrix && <MatrixBackground settings={d} />}
      {renderHeader()}
      <main>
        <PageLinks d={d} base="/pages" />
        {renderHero()}
        {d.order.filter(visible).map((k) => (
          <div key={k} hidden={!visible(k)} style={{ display: "contents" }}>
            {
              {
                projects: renderProject(),
                equipment: (
                  <div className="wrap">
                    <EquipmentLab items={d.equipment} />
                  </div>
                ),
                expertise: <Services />,
                experience: <Field />,
                about: <About />,
              }[k]
            }
          </div>
        ))}
        {d.extra.map(([name, copy, link, img], i) => (
          <section key={i} className="section wrap split">
            <h2>{name}</h2>
            <div>
              {photo(img) && (
                <img style={{ width: "100%" }} src={photo(img)} alt="" />
              )}
              <p>{copy}</p>
              {safe(link) && (
                <a className="plain" href={safe(link)}>
                  View project ↗
                </a>
              )}
            </div>
          </section>
        ))}
        <Blocks d={d} />
        <Contact />
      </main>
      <footer className="wrap">
        <Logo />
        <small>
          © {new Date().getFullYear()} {d.first} {d.last}
        </small>
        <a href={safe(d.github)}>
          GitHub <Arrow up />
        </a>
        {d.social.map(([name, url], i) => (
          <a key={i} href={safe(url)}>
            {name} ↗
          </a>
        ))}
        <a href="#home">Back to top ↑</a>
        <nav className="legal-links" aria-label="Legal and support">
          <a href="/netash-notices.html#privacy">Privacy</a>
          <a href="/netash-notices.html#terms">Terms</a>
          <a href="/netash-notices.html#delete">Delete account</a>
          <a href="/netash-notices.html#support">Support &amp; complaints</a>
        </nav>
      </footer>
    </div>
  );
}

function enhance(root, light) {
  const get = (s) => root.querySelector(s);
  const all = (s) => [...root.querySelectorAll(s)];
  const events = new AbortController();
  function on(element, event, fn) {
    element.addEventListener(event, fn, { signal: events.signal });
  }
  const menu = get(".menu"),
    theme = get(".theme"),
    nav = get("#links");
  function toggle(open) {
    nav.classList.toggle("open", open);
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute(
      "aria-label",
      open ? "Close navigation" : "Open navigation",
    );
  }
  on(menu, "click", () => toggle(!nav.classList.contains("open")));
  on(document, "click", (e) => {
    if (!menu.contains(e.target)) toggle(false);
  });
  on(document, "keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("open")) {
      toggle(false);
      menu.focus();
    }
  });
  function setMode(dark) {
    root.classList.toggle("dark", dark);
    root.classList.toggle("light", !dark);
    theme.setAttribute(
      "aria-label",
      dark ? "Use light theme" : "Use dark theme",
    );
  }
  try {
    setMode(
      ((window === parent ? localStorage.getItem("netash-theme") : null) ??
        (light ? "light" : "dark")) !== "light",
    );
  } catch {
    setMode(!light);
  }
  on(theme, "click", () => {
    setMode(!root.classList.contains("dark"));
    try {
      if (window === parent)
        localStorage.setItem(
          "netash-theme",
          root.classList.contains("dark") ? "dark" : "light",
        );
    } catch {
      /* private browsing */
    }
  });
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Nairobi",
    hour: "2-digit",
    minute: "2-digit",
  });
  const tick = () => {
    get(".time").textContent = fmt.format(new Date()) + " EAT";
  };
  tick();
  const clock = setInterval(tick, 15000);
  if (get(".project")) {
    const choices = all(".picker button"),
      images = all(".capture"),
      dialog = get(".screens dialog");
    const big = dialog.querySelector("img"),
      pane = get(".shot-scroll"),
      zoom = get(".zoom-shot");
    let current = 0;
    function magnify(large) {
      pane.classList.toggle("magnified", large);
      zoom.textContent = large ? "Fit screen" : "Zoom in";
      zoom.setAttribute("aria-pressed", String(large));
      pane.scrollTo(large ? (pane.scrollWidth - pane.clientWidth) / 2 : 0, 0);
    }
    function show(index) {
      current = (index + images.length) % images.length;
      choices.forEach((button, i) => {
        button.setAttribute("aria-pressed", String(i === current));
        images[i].hidden = i !== current;
      });
      const title = choices[current].querySelector("span").textContent;
      all(".shot-title").forEach((el) => {
        el.textContent =
          String(current + 1).padStart(2, "0") +
          " / " +
          String(images.length).padStart(2, "0") +
          " · " +
          title;
      });
      if (dialog.open) {
        const img = images[current].querySelector("img");
        big.src = img.src;
        big.alt = img.alt;
        magnify(false);
      }
    }
    function openShot() {
      dialog.showModal();
      show(current);
    }
    choices.forEach((el, i) =>
      on(el, "click", () => {
        show(i);
        if (window.matchMedia("(max-width:700px)").matches)
          get(".gallery-bar").scrollIntoView({ block: "start" });
      }),
    );
    images.forEach((el) => on(el, "click", openShot));
    on(get(".open-shot"), "click", openShot);
    all(".prev-shot").forEach((el) => on(el, "click", () => show(current - 1)));
    all(".next-shot").forEach((el) => on(el, "click", () => show(current + 1)));
    on(zoom, "click", () => magnify(!pane.classList.contains("magnified")));
    on(big, "click", () => zoom.click());
    on(dialog, "click", (e) => {
      if (
        e.target === pane ||
        e.target === dialog ||
        e.target.closest(".close")
      )
        dialog.close();
    });
    on(get(".project"), "keydown", (e) => {
      if (dialog.open && pane.classList.contains("magnified")) return;
      if (!e.target.closest(".screens,.picker")) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        show(current + (e.key === "ArrowRight" ? 1 : -1));
        if (e.target.closest(".picker")) choices[current].focus();
        else if (e.target.closest(".capture")) images[current].focus();
      }
    });
    for (const surface of [get(".handset"), pane]) {
      let start = null;
      on(surface, "touchstart", (e) => {
        start = e.touches.length === 1 ? e.touches[0] : null;
      });
      on(surface, "touchcancel", () => {
        start = null;
      });
      on(surface, "touchend", (e) => {
        if (!start || surface.classList.contains("magnified")) return;
        const end = e.changedTouches[0],
          dx = end.clientX - start.clientX,
          dy = end.clientY - start.clientY;
        start = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          if (e.cancelable) e.preventDefault();
          show(current + (dx < 0 ? 1 : -1));
        }
      });
    }
    show(
      Math.max(
        0,
        choices.findIndex(
          (button) => button.getAttribute("aria-pressed") === "true",
        ),
      ),
    );
  }
  const sections = all("main section[id]").filter(
    (x) => !x.closest("[hidden]"),
  );
  function track() {
    const active = sections
      .filter((s) => s.getBoundingClientRect().top < window.innerHeight * 0.34)
      .pop();
    for (const a of all("#links a")) {
      if (a.hash === "#" + active?.id)
        a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    }
  }
  on(window, "scroll", track);
  on(window, "resize", track);
  track();
  return () => {
    clearInterval(clock);
    events.abort();
  };
}
