import { ArtworkChoice } from "./Scene";
import Visual from "./Visual";
import { installTools, changeOrder } from "./direct";
import React, { useState, useEffect, useRef } from "react";
import { makeBlock, types } from "./Blocks";

import "./builder.css";

export function Canvas({
  d,
  slug,
  focus,
  tab,
  jump,
  patch,
  readImage,
  chooseVisual,
}) {
  const current = useRef();
  current.current = { d, slug, patch };
  const ref = useRef(),
    area = useRef();
  const [page, goPage] = useState("");
  const [size, resize] = useState("Fit"),
    [bounds, measure] = useState([0, 0]),
    [ready, mark] = useState(0);
  useEffect(() => {
    const r = new ResizeObserver(([e]) =>
      measure([e.contentRect.width, e.contentRect.height]),
    );
    r.observe(area.current);
    return () => r.disconnect();
  }, []);
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(
      () =>
        ref.current?.contentWindow.postMessage(
          { type: "netash-preview", data: d, slug, focus, tab, page },
          location.origin,
        ),
      110,
    );
    return () => clearTimeout(timer);
  }, [d, slug, focus, ready, tab, page]);
  useEffect(() => {
    const handler = (e) => {
      if (
        e.source === ref.current?.contentWindow &&
        e.origin === location.origin &&
        e.data?.type === "studio-ready"
      )
        mark((n) => n + 1);
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, []);
  useEffect(() => {
    const go = (e) => {
      if (
        e.source !== ref.current?.contentWindow ||
        e.origin !== location.origin
      )
        return;
      if (e.data?.type === "arrange" && e.data.site === slug) {
        const blocks = changeOrder(d.blocks || [], e.data);
        if (blocks) patch({ blocks });
        return;
      }
      if (e.data?.type === "photo-drop") {
        const { site, file } = e.data;
        let { block, index } = e.data;
        const cover = ref.current?.contentDocument?.querySelector(
          ".sf-hero[data-cover]",
        );
        if (!block && cover) {
          block = cover.dataset.cover;
          index = Number(cover.dataset.row);
        }
        if (site !== slug || !(file instanceof File)) return;
        readImage(file)
          .then((image) => {
            const now = current.current;
            if (now.slug !== site) return;
            if (!block) return now.patch({ portrait: image, ...(now.d.scene ? {artwork:"Photo"} : {}) });
            const blocks = now.d.blocks.map((b) => {
              if (b.id !== block) return b;
              const column = types[b.type]?.indexOf("Photo");
              if (column < 0 || !b.items[index]) return b;
              const items = b.items.map((row, i) =>
                i === index
                  ? row.map((v, j) => (j === column ? image : v))
                  : row,
              );
              return { ...b, items };
            });
            now.patch({ blocks });
          })
          .catch((err) => alert(err.message));
        return;
      }
      if (e.data?.type === "inline-edit") {
        const { site, field, block, value } = e.data;
        if (site !== slug || typeof value !== "string" || !value.trim()) return;
        if (
          !block &&
          [
            "first",
            "role",
            "intro",
            "location",
            "about",
            "more",
            "hello",
            "address",
            "hours",
          ].includes(field)
        )
          patch({ [field]: value });
        if (block && d.blocks?.some((b) => b.id === block)) {
          patch({
            blocks: d.blocks.map((b) => {
              if (b.id !== block) return b;
              if (["title", "description"].includes(field))
                return { ...b, [field]: value };
              if (!/^\d+:[0-4]$/.test(field)) return b;
              const [row, col] = field.split(":").map(Number);
              const label = types[b.type]?.[col];
              if (
                !b.items[row] ||
                !label ||
                ["Photo", "Poster", "WhatsApp number"].includes(label) ||
                label.includes("URL")
              )
                return b;
              if (label.includes("KES") && !/^[1-9]\d{0,7}$/.test(value))
                return b;
              const items = b.items.slice();
              items[row] = items[row].slice();
              items[row][col] = value;
              return { ...b, items };
            }),
          });
        }
        return;
      }
      if (
        e.origin === location.origin &&
        e.source === ref.current?.contentWindow &&
        e.data?.type === "pick-section"
      )
        jump(e.data.id);
      if (
        e.source === ref.current?.contentWindow &&
        e.origin === location.origin &&
        e.data?.type === "switch-page"
      )
        goPage(e.data.page);
    };
    window.addEventListener("message", go);
    return () => window.removeEventListener("message", go);
  }, [jump, d, slug, patch]);
  const pages = [
    ...new Set(
      (d.blocks || []).filter((b) => !b.hidden && b.page).map((b) => b.page),
    ),
  ];
  useEffect(() => {
    goPage(d.blocks?.find((b) => "block-" + b.id === focus)?.page || "");
  }, [focus, slug, d.blocks?.find((b) => "block-" + b.id === focus)?.page]);
  const [w, h] = bounds,
    width = Number(size) || Math.max(w, 360),
    scale = Math.min(1, w / width);
  return (
    <section className="canvas">
      <div
        className="devices"
        title="Double-click a section in the preview to edit it"
      >
        {pages.length ? (
          <select
            aria-label="Preview page"
            value={page}
            onChange={(e) => goPage(e.target.value)}
          >
            <option value="">Home</option>
            {pages.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        ) : (
          <strong>Live preview</strong>
        )}
        {[
          ["Fit", "Fit"],
          ["1280", "Desktop"],
          ["768", "Tablet"],
          ["390", "Phone"],
        ].map(([k, label]) => (
          <button key={k} aria-pressed={size === k} onClick={() => resize(k)}>
            {label}
          </button>
        ))}
      </div>
      <div className="surface" ref={area}>
        {d.design === "Visual" && d.visual ? (
          <Visual
            key={slug}
            d={d}
            patch={patch}
            choose={chooseVisual}
            readImage={readImage}
            style={{
              width,
              height: scale ? h / scale : h,
              transform: "scale(" + scale + ")",
              left: Math.max(0, (w - width * scale) / 2),
            }}
          />
        ) : (
          <iframe
            ref={ref}
            src="/?studioCanvas=1"
            title="Live website"
            onLoad={() => mark((n) => n + 1)}
            style={{
              width,
              height: scale ? h / scale : h,
              transform: "scale(" + scale + ")",
              left: Math.max(0, (w - width * scale) / 2),
            }}
          />
        )}
      </div>
    </section>
  );
}
export function startCanvas(render) {
  let last = "",
    site = "";
  document.body.classList.add("editing-canvas");
  const spot = (e) =>
    e.target.closest("#home,.made .tiles article,.made .tiles figure");
  function clear() {
    document.querySelector(".drop-ready")?.classList.remove("drop-ready");
  }
  document.addEventListener("dragover", (e) => {
    if (!e.dataTransfer.types.includes("Files")) {
      const field = e.target.closest("[data-edit]");
      if (field && e.dataTransfer.types.includes("text/plain")) {
        e.preventDefault();
        clear();
        field.classList.add("drop-ready");
      }
      return;
    }
    e.preventDefault();
    clear();
    spot(e)?.classList.add("drop-ready");
  });
  document.addEventListener("dragleave", clear);
  document.addEventListener("drop", (e) => {
    e.preventDefault();
    clear();
    const node = spot(e),
      file = e.dataTransfer.files[0];
    if (!file) {
      const target = e.target.closest("[data-edit]"),
        value = e.dataTransfer.getData("text/plain").trim();
      if (target && value && value.length <= 4000)
        parent.postMessage(
          {
            type: "inline-edit",
            field: target.dataset.edit,
            block: target.closest("section[id^='block-']")?.id.slice(6),
            value,
            site,
          },
          location.origin,
        );
      return;
    }
    if (!node) return;
    const block = node.closest("section[id^='block-']")?.id.slice(6);
    const index = [...node.parentElement.children].indexOf(node);
    parent.postMessage(
      { type: "photo-drop", site, block, index, file },
      location.origin,
    );
  });
  document.addEventListener(
    "click",
    (e) => {
      const field = e.target.closest("[data-edit]");
      if (field && !field.isContentEditable && field.closest(".client, .signature")) {
        e.preventDefault();
        field.dispatchEvent(
          new MouseEvent("dblclick", { bubbles: true, cancelable: true }),
        );
      }
    },
    true,
  );
  document.addEventListener("dblclick", (e) => {
    const text = e.target.closest("[data-edit]");
    if (text && !text.isContentEditable) {
      e.preventDefault();
      const before = text.textContent;
      const block = text.closest("section[id^='block-']")?.id.slice(6);
      const field = text.dataset.edit,
        editingSite = site;
      if (text.dataset.amount) text.textContent = text.dataset.amount;
      text.contentEditable = "plaintext-only";
      text.focus();
      window.getSelection().selectAllChildren(text);
      text.onkeydown = (event) => {
        if (event.isComposing) return;
        if (event.key === "Escape") text.textContent = before;
        if (["Escape", "Enter"].includes(event.key) && !event.shiftKey) {
          event.preventDefault();
          text.blur();
        }
      };
      text.onblur = () => {
        text.removeAttribute("contenteditable");
        text.onkeydown = text.onblur = null;
        const value = text.innerText.trim();
        if (
          text.dataset.amount &&
          !/^[1-9]\d{0,7}$/.test(value) &&
          value !== before
        ) {
          text.textContent = before;
          alert("Use a whole KSh price between 1 and 99999999.");
          return;
        }
        if (
          !value ||
          value === before ||
          value === text.dataset.amount ||
          value.length > 4000
        ) {
          text.textContent = before;
          return;
        }
        parent.postMessage(
          { type: "inline-edit", field, block, value, site: editingSite },
          location.origin,
        );
      };
      return;
    }
    if (text) return;
    const el = e.target.closest("section[id],footer[id],#about");
    if (el && !e.target.closest("button,a,input,summary,video"))
      parent.postMessage({ type: "pick-section", id: el.id }, location.origin);
  });
  document.documentElement.style.scrollBehavior = "auto";
  document.addEventListener(
    "click",
    (e) => {
      const a = e.target.closest("a");
      if (a?.hasAttribute("data-page"))
        parent.postMessage(
          { type: "switch-page", page: a.dataset.page },
          location.origin,
        );
      if (a && !a.getAttribute("href")?.startsWith("#")) e.preventDefault();
    },
    true,
  );
  window.addEventListener("message", (e) => {
    if (
      e.origin !== location.origin ||
      e.source !== parent ||
      parent === window ||
      e.data?.type !== "netash-preview"
    )
      return;
    const { slug, data, focus, tab, page } = e.data;
    site = slug;
    const y = window.scrollY;
    render(data, slug, page);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        installTools(slug, data);
        const key = slug + ":" + tab + ":" + focus + ":" + page;
        const el = document.getElementById(focus);
        if (key !== last && el)
          el.scrollIntoView({ block: "start", behavior: "instant" });
        else
          window.scrollTo({ top: key === last ? y : 0, behavior: "instant" });
        last = key;
      }),
    );
  });
}
export function Layout({ d, patch }) {
  return (
    <>
      {d.scene && <ArtworkChoice d={d} patch={patch} />}
      {d.scene && (
        <label>
          <input
            type="checkbox"
            checked={d.motion !== false}
            onChange={(e) => patch({ motion: e.target.checked })}
          />{" "}
          Interactive artwork and motion
        </label>
      )}
      <h3>Hero layout</h3>
      <div className="layouts">
        {["Classic", "Reverse", "Centred", "Banner"].map((x, i) => (
          <button
            key={x}
            aria-pressed={(d.layout || "Classic") === x}
            onClick={() => patch({ layout: x })}
          >
            <svg viewBox="0 0 90 46">
              <rect width="90" height="46" rx="4" fill="#071016" />
              <rect
                x={[50, 6, 30, 4][i]}
                y={i === 2 ? 4 : 5}
                width={[34, 34, 30, 82][i]}
                height={i === 2 ? 17 : 36}
                rx="3"
                fill="#357d79"
              />
              {[0, 1, 2].map((j) => (
                <rect
                  key={j}
                  x={[7, 47, 28, 10][i]}
                  y={(i === 2 ? 25 : 12) + j * 6}
                  width={j === 2 ? 17 : 34}
                  height="3"
                  fill="#c4fff3"
                />
              ))}
            </svg>
            {x}
          </button>
        ))}
      </div>
      <h3>Colour sets</h3>
      <div className="palette">
        {[
          ["Lagoon", "#60edcb", "#06171d"],
          ["Bronze", "#ffd38d", "#201810"],
          ["Orchid", "#dbb5ff", "#21152e"],
          ["Forest", "#dcf39a", "#11251e"],
          ["Rose", "#ffadac", "#2b141f"],
          ["Ice", "#a1cdff", "#101b31"],
        ].map(([n, a, b]) => (
          <button
            key={n}
            style={{ background: b, color: a }}
            onClick={() =>
              patch({
                accent: a,
                background: b,
                rain: a,
                ...(d.light !== undefined ? { light: false } : {}),
              })
            }
          >
            ● {n}
          </button>
        ))}
      </div>
      <label>
        Corner radius · {d.radius ?? 16}px
        <input
          type="range"
          min="0"
          max="40"
          value={d.radius ?? 16}
          onChange={(e) => patch({ radius: +e.target.value })}
        />
      </label>
      <label>
        Section spacing
        <input
          type="range"
          min="24"
          max="120"
          value={d.gap ?? 60}
          onChange={(e) => patch({ gap: +e.target.value })}
        />
      </label>
    </>
  );
}
export function Additions({ d, patch, focus, Picture, readImage, current }) {
  const blocks = d.blocks || [];
  const [selected, pick] = useState(blocks[0]?.id);
  useEffect(() => {
    if (current?.startsWith("block-")) pick(current.slice(6));
  }, [current]);
  useEffect(() => {
    if (selected)
      document
        .querySelector(".section-form")
        ?.scrollIntoView({ block: "nearest" });
  }, [selected]);
  const [pending, wait] = useState(false);
  const save = (a) => patch({ blocks: a });
  function choose(id) {
    pick(id);
    focus("block-" + id);
  }
  function add(type) {
    const b = makeBlock(type);
    save([...blocks, b]);
    choose(b.id);
  }
  const b = blocks.find((x) => x.id === selected);
  const change = (props) =>
    save(blocks.map((x) => (x === b ? { ...b, ...props } : x)));
  const shift = (a, i, j) => {
    const arr = a.slice();
    arr.splice(j, 0, ...arr.splice(i, 1));
    return arr;
  };
  function arrows(a, i, update) {
    return (
      <div className="tools">
        <button
          aria-label="Move up"
          disabled={!i}
          onClick={() => update(shift(a, i, i - 1))}
        >
          ↑
        </button>
        <button
          aria-label="Move down"
          disabled={i === a.length - 1}
          onClick={() => update(shift(a, i, i + 1))}
        >
          ↓
        </button>
        <button
          onClick={() => {
            const item = structuredClone(a[i]);
            if (item.id) item.id = crypto.randomUUID();
            update([...a.slice(0, i + 1), item, ...a.slice(i + 1)]);
          }}
        >
          Duplicate
        </button>
        <button
          onClick={() => {
            if (confirm("Remove this item from your draft?"))
              update(a.filter((_, j) => j !== i));
          }}
        >
          Remove
        </button>
      </div>
    );
  }
  return (
    <>
      <div className="presets">
        {Object.keys(types).map((t) => (
          <button key={t} onClick={() => add(t)}>
            + {t}
          </button>
        ))}
      </div>
      <p>
        Drag sections to reorder or use the arrows. Select a section to edit it.
      </p>
      {blocks.map((x, i) => (
        <button
          key={x.id}
          className="layer"
          aria-pressed={x.id === selected}
          draggable
          onDragStart={(e) => e.dataTransfer.setData("text/plain", x.id)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const j = blocks.findIndex(
              (z) => z.id === e.dataTransfer.getData("text/plain"),
            );
            if (j >= 0) save(shift(blocks, j, i));
          }}
          onClick={() => choose(x.id)}
        >
          ⠿　{x.title || x.type} · {x.items.length}
          {x.hidden ? " (hidden)" : ""}
        </button>
      ))}
      {b && (
        <div key={b.id} className="section-form">
          <h3>{b.type}</h3>
          {arrows(blocks, blocks.indexOf(b), save)}
          <label>
            <input
              type="checkbox"
              checked={!b.hidden}
              onChange={(e) => change({ hidden: !e.target.checked })}
            />
            Show section
          </label>
          <label>
            Section heading
            <input
              value={b.title}
              onChange={(e) => change({ title: e.target.value })}
            />
          </label>
          <label>
            Introduction
            <textarea
              value={b.description}
              onChange={(e) => change({ description: e.target.value })}
            />
          </label>
          <label>
            Page address (optional)
            <input
              value={b.page || ""}
              placeholder="e.g. shop"
              onChange={(e) =>
                change({
                  page: e.target.value
                    .toLowerCase()
                    .replace(/[^a-z0-9-]/g, "")
                    .slice(0, 42),
                })
              }
            />
          </label>
          {b.page && (
            <label>
              Page menu label
              <input
                value={b.menu || ""}
                placeholder={b.page}
                onChange={(e) => change({ menu: e.target.value })}
              />
            </label>
          )}
          <p>
            Leave blank for the home page. Use the same address to group
            sections on one page.
          </p>
          <label>
            Columns
            <select
              value={b.columns}
              onChange={(e) => change({ columns: +e.target.value })}
            >
              {[1, 2, 3, 4].map((i) => (
                <option key={i}>{i}</option>
              ))}
            </select>
          </label>
          {b.type === "Gallery" && (
            <label>
              Upload multiple photos
              <input
                type="file"
                multiple
                disabled={pending}
                accept="image/png,image/jpeg,image/webp"
                onChange={async (e) => {
                  const files = [...e.target.files];
                  e.target.value = "";
                  wait(true);
                  try {
                    const photos = [];
                    for (const file of files) {
                      photos.push([await readImage(file), ""]);
                      if (photos.length > 24)
                        throw Error("Choose up to 24 photos at once.");
                    }
                    change({ items: [...b.items, ...photos] });
                  } catch (err) {
                    alert(err.message);
                  } finally {
                    wait(false);
                  }
                }}
              />
            </label>
          )}
          {b.type === "Shop" && (
            <p>
              Orders open in WhatsApp, grouped by number. Leave the seller
              number blank to use the site contact. Stock and payment are
              confirmed manually.
            </p>
          )}
          {b.items.map((row, i) => (
            <details key={i}>
              <summary>
                {b.type === "Gallery"
                  ? "Photo " + (i + 1)
                  : row[0] || "New item"}
              </summary>
              {types[b.type].map((n, j) => {
                const update = (v) =>
                  change({
                    items: b.items.map((r, k) =>
                      k === i ? r.map((s, l) => (l === j ? v : s)) : r,
                    ),
                  });
                if (["Photo", "Poster"].includes(n))
                  return <Picture key={j} value={row[j]} onChange={update} />;
                return (
                  <label key={j}>
                    {n}
                    <textarea
                      rows={
                        ["Description", "Details", "Quote", "Answer"].includes(
                          n,
                        )
                          ? 3
                          : 1
                      }
                      value={row[j]}
                      onChange={(e) => update(e.target.value)}
                    />
                  </label>
                );
              })}
              {arrows(b.items, i, (items) => change({ items }))}
            </details>
          ))}
          <button
            className="addrow"
            onClick={() =>
              change({ items: [...b.items, types[b.type].map(() => "")] })
            }
          >
            + Add {b.type === "Shop" ? "product" : "item"}
          </button>
        </div>
      )}
    </>
  );
}
export function Business({ d, patch, token, manager }) {
  const [note, status] = useState("");
  const input = (k, n) => (
    <label key={k}>
      {n}
      <input
        value={d[k] || ""}
        onChange={(e) => patch({ [k]: e.target.value })}
      />
    </label>
  );
  return (
    <>
      {input("phone", "Call button · phone number")}
      {input("address", "Address")}
      {input("map", "Map URL")}
      {input("hours", "Opening hours")}
      <h3>Manual M-Pesa</h3>
      <label>
        Payment method
        <select
          value={d.payment || "Off"}
          onChange={(e) =>
            patch({
              payment: e.target.value,
              merchant: "",
              recipient: "",
              reference: "",
            })
          }
        >
          <option>Off</option>
          <option>PayBill</option>
          <option>Till</option>
        </select>
      </label>
      {d.payment && d.payment !== "Off" && (
        <>
          {input("merchant", d.payment + " number")}
          {input("recipient", "Registered recipient name")}
          {d.payment === "PayBill" &&
            input("reference", "Public account reference or instructions")}
          <p>
            Check the recipient before publishing. Never enter a PIN, private
            customer reference or API secret.
          </p>
        </>
      )}
      {manager && (
        <>
          <h3>Safaricom Daraja</h3>
          <p>
            Sandbox only. Only the server-configured test number is used. No
            live payments.
          </p>
          {["Check sandbox", "Simulate KSh 1"].map((label, i) => (
            <button
              key={label}
              onClick={async () => {
                status("Checking…");
                try {
                  const res = await fetch("/api/daraja", {
                    method: "POST",
                    headers: {
                      Authorization: "Bearer " + token,
                      "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ simulate: i === 1 }),
                  });
                  const v = await res.json();
                  status(v.message);
                } catch {
                  status("Connection unavailable.");
                }
              }}
            >
              {label}
            </button>
          ))}
          <p role="status">{note}</p>
        </>
      )}
    </>
  );
}
