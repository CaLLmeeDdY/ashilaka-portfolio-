import { siteName } from "./siteAddress.js";
import React, { useState, useEffect, useRef } from "react";
import { catalog, fromTemplate, imageURL } from "./catalog";
import { PublicSite } from "./main";

const categories = ["All", ...new Set(catalog.map((t) => t.category))];
const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 49)
    .replace(/^-|-$/g, "");
export default function Templates({
  close,
  apply,
  readImage,
  sites,
  busy,
  assigned,
}) {
  const modal = useRef(null),
    [query, search] = useState(""),
    [cat, filter] = useState("All"),
    [pick, choose] = useState(null),
    [d, set] = useState(null),
    [url, address] = useState(""),
    [manual, custom] = useState(false),
    [page, go] = useState(""),
    [err, say] = useState(""),
    [loading, wait] = useState(false);
  useEffect(() => {
    modal.current.showModal();
    return () => modal.current?.close();
  }, []);
  const matches = catalog.filter(
    (t) =>
      (cat === "All" || cat === t.category) &&
      [
        t.scene,
        t.title,
        t.category,
        t.first,
        t.role,
        t.location,
        t.type,
        t.intro,
        t.heading,
      ]
        .join(" ")
        .toLowerCase()
        .replaceAll(" ", "")
        .includes(query.trim().toLowerCase().replaceAll(" ", "")),
  );
  function view(t) {
    choose(t);
    go("");
    say("");
    custom(false);
    if (t) {
      set(fromTemplate(t));
      address(slugify(t.first));
    }
    modal.current.scrollTop = 0;
  }
  async function upload(file) {
    if (!file || loading) return;
    wait(true);
    try {
      const portrait = await readImage(file);
      set((v) => ({ ...v, portrait }));
      say("");
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <dialog
      className="template-dialog"
      ref={modal}
      aria-label="Template gallery"
      onCancel={close}
    >
      <header>
        <strong>
          NETASH <em>/</em> Templates
        </strong>
        {pick && (
          <button onClick={() => view(null)} disabled={loading}>
            ← All designs
          </button>
        )}
        <button onClick={close} aria-label="Close gallery">
          Close ×
        </button>
      </header>
      {!pick ? (
        <div className="browse">
          <div className="browse-top">
            <div>
              <small>
                {catalog.length} DESIGNS · {categories.length - 1} COLLECTIONS
              </small>
              <h1>Start with a template</h1>
            </div>
            <input
              type="search"
              aria-label="Find a template"
              placeholder="Search names, trades or cities"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </div>
          <div className="filters">
            {categories.map((c) => (
              <button
                key={c}
                aria-pressed={cat === c}
                onClick={() => filter(c)}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="t-grid">
            {matches.map((t) => (
              <button className="t-card" key={t.title} onClick={() => view(t)}>
                <div
                  className={"t-art " + t.scene + " " + t.design}
                  style={{
                    background: t.background,
                    color:
                      t.background[1] === "f" || t.background[1] === "e"
                        ? "#171f29"
                        : "#fff",
                    "--highlight": t.accent,
                  }}
                >
                  <img
                    loading="lazy"
                    src={imageURL(t.photo)}
                    alt=""
                    onError={(e) => (e.target.style.visibility = "hidden")}
                  />
                  <div>
                    <small>{t.location}</small>
                    <b>{t.first}</b>
                    <span>{t.role}</span>
                    <i />
                  </div>
                </div>
                <div className="t-caption">
                  <div>
                    <b>{t.title}</b>
                    <small>
                      {t.category} · {t.scene}
                    </small>
                  </div>
                  <span>Preview</span>
                </div>
              </button>
            ))}
          </div>
          {!matches.length && (
            <p>
              No matches.{" "}
              <button
                onClick={() => {
                  filter("All");
                  search("");
                }}
              >
                Show all designs
              </button>
            </p>
          )}
        </div>
      ) : (
        <div className="t-work">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!d.first.trim()) return say("Enter a name.");
              if (assigned)
                return apply({ ...d, first: d.first.trim() }, assigned);
              if (!siteName(url) || sites.includes(url))
                return say(
                  "Choose a new address of 2–49 lowercase letters, numbers or hyphens.",
                );
              apply(
                { ...d, projectName: d.first.trim(), first: d.first.trim() },
                url,
              );
            }}
          >
            <small>{pick.category.toUpperCase()}</small>
            <h2>{pick.title}</h2>
            <p>
              {["Globe", "Knot", "Grid", "Sun", "Echo"].includes(pick.scene)
                ? "Drag the 3D artwork to turn it."
                : "Use the photo arrows to browse the collection."}{" "}
              Open the draft to edit directly on the page.
            </p>
            <label>
              Name on website
              <input
                required
                value={d.first}
                onChange={(e) => {
                  set({ ...d, first: e.target.value });
                  if (!manual) address(slugify(e.target.value));
                }}
              />
            </label>
            <label
              className="t-drop"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                upload(e.dataTransfer.files[0]);
              }}
            >
              {loading ? "Preparing…" : "Drop a photo or choose a file"}
              <input
                aria-label="Template photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => upload(e.target.files[0])}
              />
            </label>
            {!assigned && (
              <label>
                Website address · netash.co.ke/
                <input
                  required
                  value={url}
                  onChange={(e) => {
                    custom(true);
                    address(e.target.value.toLowerCase());
                    say("");
                  }}
                />
              </label>
            )}
            {err && <p role="alert">{err}</p>}
            <button className="t-use" disabled={loading || busy}>
              {assigned ? "Try in my draft" : "Create private draft"}
            </button>
            <p>
              Opens in demo mode. Replace sample photos and text before
              publishing.
            </p>
          </form>
          <div
            className="t-preview"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              upload(e.dataTransfer.files[0]);
            }}
            onClickCapture={(e) => {
              const a = e.target.closest("a");
              if (!a) return;
              e.preventDefault();
              if (a.hasAttribute("data-page")) {
                go(a.dataset.page);
                e.currentTarget.scrollTop = 0;
              } else if (a.hash)
                e.currentTarget.querySelector(a.hash)?.scrollIntoView();
            }}
          >
            <PublicSite
              key={pick.title + page}
              slug="sample-design"
              data={d}
              previewPage={page}
            />
          </div>
        </div>
      )}
    </dialog>
  );
}
