import React, { useState, useEffect } from "react";
import { photo, safe } from "./store";
import { Blocks, PageLinks } from "./Blocks";
import "./fibre.css";

// The canvas re-mounts PublicSite on each edit. Keep the selected plan tab during that session.
const tabs = new Map(),
  slides = new Map();
const field = (i, j) => i + ":" + j;
function Pic({ src, alt = "", className }) {
  return photo(src) ? (
    <img
      className={className}
      src={photo(src)}
      alt={alt}
      referrerPolicy="no-referrer"
    />
  ) : null;
}
export default function Fibre({ d, slug, base }) {
  const editor = location.search === "?studioCanvas=1" && parent !== window;
  const visible = (d.blocks || []).filter(
    (b) => !b.hidden && !b.page && b.items?.length,
  );
  const find = (part) => visible.find((b) => b.part === part);
  const mast = find("mast"),
    extra = find("slides"),
    plans = visible.filter((b) => b.part === "plans");
  const [nav, menu] = useState(false),
    [slide, turn] = useState(editor ? slides.get(slug) || 0 : 0),
    [tab, pick] = useState(editor ? tabs.get(slug) : null),
    [pause, stop] = useState(false);
  const selected = plans.find((b) => b.id === tab) || plans[0];
  const count = 1 + (extra?.items.length || 0);
  useEffect(() => {
    if (editor) slides.set(slug, slide);
  }, [editor, slug, slide]);
  const current = slide % count,
    active = extra?.items[current - 1];
  useEffect(() => {
    if (
      editor ||
      pause ||
      count < 2 ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const time = setInterval(() => turn((n) => (n + 1) % count), 8200);
    return () => clearInterval(time);
  }, [count, editor, pause]);
  useEffect(() => {
    if (!editor) return;
    const listener = (e) => {
      if (
        e.source !== parent ||
        e.origin !== location.origin ||
        e.data?.type !== "netash-preview"
      )
        return;
      const id = e.data.focus?.slice(6);
      if (plans.some((b) => b.id === id)) {
        tabs.set(slug, id);
        pick(id);
      }
    };
    addEventListener("message", listener);
    return () => removeEventListener("message", listener);
  }, [slug, editor, plans]);
  const labels = mast?.items[0][1]?.split("|") || [];
  const jump = [
    "home",
    find("about")?.id,
    plans[0]?.id,
    find("coverage")?.id,
    find("news")?.id,
    find("news")?.id,
    find("foot")?.id,
  ];
  const link = (i) =>
    "#" + (jump[i] ? (i ? "block-" + jump[i] : "home") : "contact");
  const destination = find("coverage")
    ? "#block-" + find("coverage").id
    : "#contact";
  const action = (label, url) =>
    !d.demo && safe(url) ? (
      <a className="sf-button" target="_blank" rel="noreferrer" href={url}>
        {label}
      </a>
    ) : (
      <a className="sf-button" href={destination}>
        {label}
      </a>
    );
  function render(b) {
    const [a, z] = b.items;
    const attrs = { key: b.id, id: "block-" + b.id };
    if (b.part === "mast" || b.part === "slides") return null;
    if (b.part === "benefits")
      return (
        <section key={b.id} id={attrs.id} className="sf-benefits">
          <div className="sf-width">
            {b.items.map(([name], i) => (
              <div key={i}>
                <b aria-hidden="true">
                  {["⚙", "☏", "8K", "◴", "▣", "◎"][i % 6]}
                </b>
                <strong data-edit={field(i, 0)}>{name}</strong>
              </div>
            ))}
          </div>
        </section>
      );
    if (b.part === "plans") {
      if (b !== plans[0]) return null;
      return (
        <div className="sf-pricing sf-width" key={b.id}>
          <small>Our Packages</small>
          <h2>{selected.description}</h2>
          <div className="sf-tabs">
            {plans.map((p) => (
              <button
                key={p.id}
                aria-pressed={selected === p}
                onClick={() => {
                  pick(p.id);
                  if (editor) tabs.set(slug, p.id);
                }}
              >
                {p.title}
              </button>
            ))}
          </div>
          {plans.map((p) => (
            <section
              key={p.id}
              hidden={selected !== p}
              id={"block-" + p.id}
              className="made sf-plans"
            >
              <div className="tiles">
                {p.items.map(([name, features, price, pic], i) => (
                  <article key={i}>
                    <div className="sf-pack">
                      <Pic src={pic} alt={name} />
                      <div>
                        <h3 data-edit={field(i, 0)}>{name}</h3>
                        <span>{features.split("\n")[0]}</span>
                      </div>
                    </div>
                    <div className="sf-cost">
                      <div className="sf-lines" data-edit={field(i, 1)}>
                        {features}
                      </div>
                      <b data-edit={field(i, 2)} data-amount={price}>
                        KES {Number(price).toLocaleString("en-KE")}
                      </b>
                      <em>/ month</em>
                      {action(d.hello, d.chat)}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      );
    }
    if (b.part === "about")
      return (
        <section key={b.id} id={attrs.id} className="sf-about sf-width">
          <div>
            <Pic src={a[2]} />
            <Pic src={z?.[2]} />
          </div>
          <div>
            <small data-edit="description">{b.description}</small>
            <h2 data-edit="title">{b.title}</h2>
            <strong data-edit="0:0">{a[0]}</strong>
            <p data-edit="0:1">{a[1]}</p>
            <div className="sf-points" data-edit="1:1">
              {z?.[1]}
            </div>
            {action(a[3], a[4])}
          </div>
        </section>
      );
    if (b.part === "promo")
      return (
        <section key={b.id} id={attrs.id} className="sf-promo">
          <Pic src={a[2]} />
          <div className="sf-width">
            <div>
              <small data-edit="description">{b.description}</small>
              <h2 data-edit="title">{b.title}</h2>
              <p data-edit="1:0">{z?.[0]}</p>
              <h3 data-edit="0:0">{a[0]}</h3>
              <p data-edit="0:1">{a[1]}</p>
              {action(a[3], a[4])}
            </div>
            <i data-edit="1:1">{z?.[1]}</i>
          </div>
        </section>
      );
    if (b.part === "news")
      return (
        <section key={b.id} id={attrs.id} className="made sf-news">
          <small data-edit="description">{b.description}</small>
          <h2 data-edit="title">{b.title}</h2>
          <div className="tiles sf-width">
            {b.items.map(([name, copy, image, date, url], i) => (
              <article key={i}>
                <Pic src={image} alt={name} />
                <div>
                  <strong data-edit={field(i, 3)}>{date}</strong>
                  <h3 data-edit={field(i, 0)}>{name}</h3>
                  <p data-edit={field(i, 1)}>{copy}</p>
                  {!d.demo && safe(url) ? (
                    <a href={url}>Read more →</a>
                  ) : (
                    <strong>Read more →</strong>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      );
    if (b.part === "coverage")
      return (
        <section key={b.id} id={attrs.id} className="sf-coverage sf-width">
          <h3 data-edit="title">{b.title}</h3>
          <div>
            <span data-edit="0:1">{a[1]}</span>
            {!d.demo && safe(a[4]) ? (
              <a className="sf-button" href={a[4]}>
                {a[0]}
              </a>
            ) : (
              <span className="sf-button" data-edit="0:0">
                {a[0]}
              </span>
            )}
          </div>
        </section>
      );
    if (b.part === "foot")
      return (
        <section key={b.id} id={attrs.id} className="sf-foot">
          <div className="sf-width">
            {b.items.map(([title, copy, pic], i) => (
              <div key={i}>
                {photo(pic) ? (
                  <Pic src={pic} alt={title} />
                ) : (
                  <h3 data-edit={field(i, 0)}>{title}</h3>
                )}
                <p data-edit={field(i, 1)}>{copy}</p>
              </div>
            ))}
          </div>
          <div id="contact" className="sf-width">
            © {new Date().getFullYear()} <span data-edit="0:0">{a[0]}</span>
            {!d.demo && d.email && <a href={"mailto:" + d.email}>{d.email}</a>}
          </div>
        </section>
      );
    return (
      <div key={b.id} className="sf-width">
        <Blocks
          d={{
            ...d,
            blocks: [b],
            phone: "",
            address: "",
            hours: "",
            map: "",
            payment: "Off",
          }}
        />
      </div>
    );
  }
  return (
    <div
      className="client sf-site"
      style={{
        "--sf": d.accent,
        "--canvas": d.background,
        "--curve": (d.radius ?? 16) + "px",
        "--sfspace": (d.gap ?? 60) + "px",
        fontFamily: d.font === "System" ? "Manrope,Arial,sans-serif" : d.font,
      }}
    >
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap"
      />
      {mast && (
        <section className="sf-head sf-width" id={"block-" + mast.id}>
          <div className="sf-logo">
            <Pic src={mast.items[0][2]} alt={d.first} />
            {!photo(mast.items[0][2]) && d.first}
          </div>
          <div className="sf-contact">
            <span data-edit="1:0">{mast.items[1]?.[0]}</span>
            <b>f　◎　in</b>
          </div>
          <button
            aria-label="Toggle menu"
            aria-expanded={nav}
            onClick={() => menu(!nav)}
          >
            ☰
          </button>
          <div className={"sf-links" + (nav ? " sf-open" : "")}>
            {labels.map((x, i) => (
              <a key={i} href={link(i)} onClick={() => menu(false)}>
                {x.trim()}
              </a>
            ))}
            <div>
              <span data-edit="description">{mast.description}</span>
              <b data-edit="1:1">{mast.items[1]?.[1]}</b>
            </div>
          </div>
        </section>
      )}
      <section
        id="home"
        className="sf-hero"
        data-cover={active ? extra.id : undefined}
        data-row={current - 1}
      >
        <div className="sf-width sf-hero-inner">
          {active ? (
            <section id={"block-" + extra.id} className="sf-copy">
              <b data-edit={field(current - 1, 3)}>{active[3]}</b>
              <h1 data-edit={field(current - 1, 0)}>{active[0]}</h1>
              <p data-edit={field(current - 1, 1)}>{active[1]}</p>
              {action(d.hello, active[4])}
            </section>
          ) : (
            <div className="sf-copy">
              <b data-edit="location">{d.location}</b>
              <h1 data-edit="role">{d.role}</h1>
              <p data-edit="intro">{d.intro}</p>
              <a className="sf-button" href={destination}>
                <span data-edit="hello">{d.hello}</span>
              </a>
            </div>
          )}
          {count > 1 && (
            <div className="sf-controls">
              <button
                aria-label="Previous slide"
                onClick={() => {
                  turn((current + count - 1) % count);
                  stop(true);
                }}
              >
                ←
              </button>
              <button
                aria-label="Next slide"
                onClick={() => {
                  turn((current + 1) % count);
                  stop(true);
                }}
              >
                →
              </button>
              {!editor && (
                <button
                  aria-label="Pause or resume"
                  onClick={() => stop(!pause)}
                >
                  {pause ? "▶" : "Ⅱ"}
                </button>
              )}
            </div>
          )}
        </div>
        {[d.portrait, ...(extra?.items || []).map((row) => row[2])].map(
          (src, i) => (
            <Pic
              key={i}
              className={current === i ? "sf-back" : "sf-off"}
              src={src}
            />
          ),
        )}
      </section>
      <PageLinks d={d} base={base} />
      {visible.map(render)}
      {d.demo && (
        <div className="sf-notice">
          Studio demo · Ordering, account access and coverage checks are
          disabled.
        </div>
      )}
    </div>
  );
}
