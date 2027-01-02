import React, { useState } from "react";
import { safe, photo } from "./store";

export const types = {
  Gallery: ["Photo", "Caption"],
  Shop: [
    "Product",
    "Description",
    "Price (KES)",
    "Photo",
    "Seller",
    "WhatsApp number",
  ],
  Feature: ["Title", "Description", "Photo", "Button", "URL"],
  Rooms: ["Room", "Details", "Rate per night (KES)", "Photo", "Booking URL"],
  Menu: ["Item", "Description", "Price (KES)", "Photo"],
  Testimonials: ["Name", "Quote", "Photo"],
  FAQ: ["Question", "Answer"],
  Video: ["Title", "MP4 URL", "Poster"],
  Links: ["Label", "URL"],
};
export const makeBlock = (type) => ({
  id: crypto.randomUUID(),
  type,
  title: type === "Shop" ? "Shop" : type,
  description: "",
  columns: type === "Feature" || type === "FAQ" ? 1 : 3,
  items: [],
  hidden: false,
});
export const digits = (s) =>
  String(s || "")
    .replace(/[^0-9]/g, "")
    .replace(/^0/, "254");
const validPhone = (s) => /^[1-9]\d{7,14}$/.test(digits(s));
const money = (n) => "KSh " + Number(n).toLocaleString("en-KE");
function wa(site, number, text) {
  if (site.demo) return "";
  const base = number
    ? validPhone(number)
      ? "https://wa.me/" + digits(number)
      : ""
    : safe(site.chat);
  if (!base || !/^https:\/\/wa\.me\/[1-9]\d{7,14}(?:[?].*)?$/i.test(base))
    return "";
  try {
    const url = new URL(base);
    url.searchParams.set("text", text);
    return url.href;
  } catch {
    return "";
  }
}
export function validateSite(d) {
  if (d.phone && !validPhone(d.phone))
    return "Check the call number in Payments.";
  if (
    d.payment &&
    d.payment !== "Off" &&
    (!/^\d{4,12}$/.test(d.merchant || "") ||
      !d.recipient?.trim() ||
      (d.payment === "PayBill" && !d.reference?.trim()))
  )
    return "Add the verified business number, recipient and PayBill reference under Payments.";
  for (const b of d.blocks || []) {
    if (b.hidden) continue;
    if (b.page && !/^[a-z0-9][a-z0-9-]*$/.test(b.page))
      return "Page names must start with a letter or digit.";
    if (!b.items.length) continue;
    for (const row of b.items) {
      if (!row[0]?.trim())
        return "Complete the first field of each item in " + b.title;
      if (!d.demo && b.type === "Shop" && !wa(d, row[5], "Order"))
        return "Add a WhatsApp number for each seller or a WhatsApp URL under Contact.";
      for (const [i, key] of types[b.type].entries()) {
        const v = row[i];
        if (key.includes("(KES)") && (!/^\d{1,8}$/.test(v) || Number(v) < 1))
          return "Use whole KSh prices greater than zero in " + b.title;
        if (
          key.includes("URL") &&
          (v || ["Video", "Links"].includes(b.type)) &&
          !safe(v)
        )
          return "Use HTTPS links in " + b.title;
        if (["Photo", "Poster"].includes(key) && v && !photo(v))
          return "Check the picture in " + b.title;
      }
    }
  }
}
function Cart({ b, d, cart, set }) {
  const groups = new Map();
  b.items.forEach(([name, , price, , seller, number], i) => {
    const n = cart[i] || 0;
    if (!n) return;
    const key = wa(d, number, "");
    if (!groups.has(key))
      groups.set(key, { seller, number, lines: [], total: 0 });
    const g = groups.get(key);
    g.total += n * Number(price);
    g.lines.push({ i, n, name, price });
  });
  if (!groups.size) return null;
  return (
    <div className="shop-cart">
      <h3>Your basket</h3>
      {[...groups.values()].map(({ seller, number, lines, total }, j) => {
        const url = wa(
          d,
          number,
          [
            "Order enquiry for " + d.first,
            ...lines.map(
              (a) => a.n + " × " + a.name + " (" + money(a.n * a.price) + ")",
            ),
            "Subtotal " + money(total),
            "Please confirm availability, delivery and payment details.",
          ].join("\n"),
        );
        return (
          <div key={j}>
            <strong>{seller}</strong>
            {lines.map(({ i, n, name, price }) => (
              <div className="qty" key={i}>
                <span>
                  {name} · {money(n * price)}
                </span>
                <button
                  aria-label={"Remove one " + name}
                  onClick={() => set({ ...cart, [i]: n - 1 })}
                >
                  −
                </button>
                {n}
                <button
                  disabled={n >= 99}
                  aria-label={"Add one " + name}
                  onClick={() => set({ ...cart, [i]: n + 1 })}
                >
                  +
                </button>
              </div>
            ))}
            <p>Subtotal · {money(total)}</p>
            {url ? (
              <a className="act" href={url}>
                Order via WhatsApp ↗
              </a>
            ) : (
              <small>
                {d.demo
                  ? "Demo basket · Orders are disabled."
                  : "Add a WhatsApp contact in Studio."}
              </small>
            )}
          </div>
        );
      })}
      {!d.demo && (
        <p>
          Send your order in WhatsApp. Confirm availability and delivery with
          the seller before paying.
        </p>
      )}
    </div>
  );
}
function Block({ b, d }) {
  const [cart, set] = useState({});
  const [open, zoom] = useState(-1);
  const type = b.type;
  return (
    <section id={"block-" + b.id} className={"made wrap kind-" + type}>
      <h2 data-edit="title">{b.title}</h2>
      {b.description && <p data-edit="description">{b.description}</p>}
      <div className="tiles" style={{ "--cols": b.columns }}>
        {b.items.map((r, i) => {
          const [a, c, x, y, z, n] = r;
          if (type === "FAQ")
            return (
              <details key={i}>
                <summary>
                  <span data-edit={i + ":0"}>{a}</span>
                </summary>
                <p data-edit={i + ":1"}>{c}</p>
              </details>
            );
          if (type === "Gallery")
            return (
              <figure key={i}>
                {photo(a) && (
                  <button
                    onClick={() => zoom(i)}
                    aria-label={"Enlarge " + (c || "photo")}
                  >
                    <img loading="lazy" decoding="async" src={photo(a)} alt={c} />
                  </button>
                )}
                <figcaption data-edit={i + ":1"}>{c}</figcaption>
              </figure>
            );
          if (type === "Links")
            return (
              <a key={i} className="act" href={safe(c)}>
                <span data-edit={i + ":0"}>{a}</span> ↗
              </a>
            );
          if (type === "Video")
            return (
              <div key={i}>
                <h3 data-edit={i + ":0"}>{a}</h3>
                <video
                  controls
                  preload="none"
                  poster={photo(x) || undefined}
                  src={safe(c) || undefined}
                />
              </div>
            );
          const image = photo(
            ["Testimonials", "Feature"].includes(type) ? x : y,
          );
          return (
            <article key={i}>
              {image && <img src={image} alt={a} loading="lazy" />}
              <div>
                {type === "Shop" && z && (
                  <small data-edit={i + ":4"}>{z}</small>
                )}
                <h3 data-edit={i + ":0"}>{a}</h3>
                <p data-edit={i + ":1"}>{c}</p>
                {["Shop", "Rooms", "Menu"].includes(type) && x && (
                  <strong>
                    <span data-edit={i + ":2"} data-amount={x}>
                      {money(x)}
                    </span>
                    {type === "Rooms" ? " / night" : ""}
                  </strong>
                )}
                {type === "Shop" && (
                  <button
                    className="act"
                    disabled={(cart[i] || 0) >= 99}
                    onClick={() => set({ ...cart, [i]: (cart[i] || 0) + 1 })}
                  >
                    Add to basket{cart[i] ? " · " + cart[i] : ""}
                  </button>
                )}
                {type === "Feature" && safe(z) && (
                  <a className="act" href={safe(z)}>
                    <span data-edit={i + ":3"}>{y || "Learn more"}</span> ↗
                  </a>
                )}
                {type === "Rooms" &&
                  (safe(z) || wa(d, "", "Room enquiry: " + a)) && (
                    <a
                      className="act"
                      href={safe(z) || wa(d, "", "Room enquiry: " + a)}
                    >
                      Check availability ↗
                    </a>
                  )}
              </div>
            </article>
          );
        })}
      </div>
      {open >= 0 && b.items[open] && (
        <div
          className="image-view"
          role="dialog"
          aria-label="Enlarged photo"
          onClick={() => zoom(-1)}
          onKeyDown={(e) => {
            if (e.key === "Escape") zoom(-1);
          }}
        >
          <button autoFocus>Close ×</button>
          <img src={photo(b.items[open][0])} alt={b.items[open][1]} />
        </div>
      )}
      {type === "Shop" && <Cart b={b} d={d} cart={cart} set={set} />}
    </section>
  );
}
export function PageLinks({ d, base }) {
  const pages = new Map();
  for (const b of d.blocks || [])
    if (
      !b.hidden &&
      b.items.length &&
      b.page &&
      /^[a-z0-9-]+$/.test(b.page) &&
      !pages.has(b.page)
    )
      pages.set(b.page, b.menu || b.page);
  if (!pages.size) return null;
  return (
    <div className="page-links wrap">
      {[...pages].map(([key, label]) => (
        <a key={key} data-page={key} href={base + "/" + key}>
          {label} ↗
        </a>
      ))}
    </div>
  );
}
export function Blocks({ d, all = false }) {
  return (
    <>
      {(d.blocks || [])
        .filter(
          (b) =>
            !b.hidden &&
            (b.items.length || location.search === "?studioCanvas=1") &&
            (all || !b.page),
        )
        .map((b) => (
          <Block key={b.id} b={b} d={d} />
        ))}
      {(d.phone ||
        d.address ||
        d.map ||
        d.hours ||
        (d.payment && d.payment !== "Off")) && (
        <section className="made wrap" id="business">
          <h2>
            {d.payment && d.payment !== "Off"
              ? "Contact & payment"
              : "Visit or call"}
          </h2>
          <p data-edit="address">{d.address}</p>
          <p data-edit="hours">{d.hours}</p>
          {validPhone(d.phone) && (
            <a className="act" href={"tel:+" + digits(d.phone)}>
              Call {d.phone}
            </a>
          )}
          {safe(d.map) && (
            <a className="act" href={safe(d.map)}>
              Directions ↗
            </a>
          )}
          {d.payment && d.payment !== "Off" && (
            <div className="shop-cart">
              <h3>Manual M-Pesa · {d.payment}</h3>
              <p>
                {d.payment === "PayBill" ? "Business number" : "Buy Goods Till"}{" "}
                · <strong>{d.merchant}</strong>
              </p>
              {d.payment === "PayBill" && <p>Account · {d.reference}</p>}
              <p>
                Confirm the recipient is {d.recipient} before entering your PIN
                on your phone. This page does not verify payment.
              </p>
            </div>
          )}
        </section>
      )}
    </>
  );
}
