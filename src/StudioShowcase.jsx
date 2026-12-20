import { useEffect, useRef, useState } from "react";
import "./showcase.css";

const samples = [
  ["Café", "Kahawa House", "Nairobi · Coffee bar", "View the menu", "coffee"],
  ["Hotel", "Maji Bay", "Watamu · Coastal retreat", "Explore rooms", "hotel"],
  ["Portfolio", "Nia Lens", "Nairobi · Photographer", "View my work", "camera"],
];
const inks = [
  ["Honey", "#ffda93"],
  ["Mint", "#82f7db"],
  ["Lilac", "#dbbeff"],
];
export default function StudioShowcase({ chat }) {
  const [sample, change] = useState(0),
    [name, rename] = useState(""),
    [tone, colour] = useState(0),
    [watch, tour] = useState(false),
    [src, photo] = useState(""),
    [error, report] = useState("");
  const video = useRef(),
    pick = useRef(),
    url = useRef("");
  useEffect(
    () => () => {
      if (url.current) URL.revokeObjectURL(url.current);
    },
    [],
  );
  const [category, title, location, action, image] = samples[sample];
  function replace(file) {
    if (!file) return;
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 8000000
    )
      return report("Choose a PNG, JPEG or WebP up to 8 MB.");
    clearPhoto();
    url.current = URL.createObjectURL(file);
    photo(url.current);
  }
  function clearPhoto() {
    if (url.current) URL.revokeObjectURL(url.current);
    url.current = "";
    photo("");
    report("");
    if (pick.current) pick.current.value = "";
  }
  function reset() {
    clearPhoto();
    rename("");
    colour(sample);
  }
  const contact = /^https:\/\/wa\.me\/\d+\/?$/i.test(chat || "")
    ? chat +
      "?text=" +
      encodeURIComponent(
        "Hi Edwin, I tried NETASH Studio. Could you quote me for a " +
          category.toLowerCase() +
          " website?",
      )
    : "#contact";
  return (
    <article className="studio-work" id="studio">
      <div className="studio-copy">
        <p className="eyebrow">Web design / Client websites</p>
        <h2>
          NETASH <span>Studio</span>
        </h2>
        <p>
          I build portfolios, business websites and online shops. Once I’ve set
          up your site, you can change a photo, update prices or rewrite a
          headline from your own dashboard.
        </p>
        <div className="studio-steps">
          <details>
            <summary>01　Choose a starting point</summary>
            <p>
              Pick a template for your business or bring a page you own. Clone
              Mode can preserve the layout of a public page. Forms, sign-ins and
              checkout need separate setup.
            </p>
          </details>
          <details>
            <summary>02　Edit with a live preview</summary>
            <p>
              I invite you to your project. Edit text, drop in photos, adjust
              colours and rearrange sections. Undo mistakes and check the layout
              on phone, tablet and desktop.
            </p>
          </details>
          <details>
            <summary>03　Review and go live</summary>
            <p>
              Save a private draft and submit it to me for review. I check the
              preview before publishing. Start with a hosted link or ask me to
              connect a domain you own.
            </p>
          </details>
        </div>
        <div className="actions">
          <a
            className="primary"
            href={contact}
            target={contact === "#contact" ? undefined : "_blank"}
            rel="noreferrer"
          >
            Request a website ↗
          </a>
          <a href="/client" className="plain">
            Client sign-in ↗
          </a>
        </div>
      </div>
      <div className="studio-demo">
        <div className="demo-switch" role="group" aria-label="Studio demo">
          <button
            aria-pressed={!watch}
            onClick={() => {
              video.current?.pause();
              tour(false);
            }}
          >
            Try editing
          </button>
          <button
            aria-pressed={watch}
            onClick={() => {
              tour(true);
              video.current?.play().catch(() => {});
            }}
          >
            ▶ Watch demo · 0:32
          </button>
        </div>
        <div hidden={!watch}>
          <video
            ref={video}
            controls
            playsInline
            preload="none"
            aria-label="Creating Kahawa House in NETASH Studio"
            src="/studio-tour.mp4"
          >
            <track
              kind="captions"
              src="/studio-tour.vtt"
              srcLang="en"
              label="English"
            />
          </video>
          <p>
            Watch me set up a café, add product photos and prices, then test the
            basket and gallery. Recorded in an earlier version of Studio.
          </p>
          <button
            className="demo-link"
            onClick={() => {
              video.current?.pause();
              tour(false);
            }}
          >
            Try your own design →
          </button>
        </div>
        <div hidden={watch}>
          <div
            className="demo-frame"
            style={{ "--ink": inks[tone][1] }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              replace(e.dataTransfer.files[0]);
            }}
          >
            <img
              loading="lazy"
              src={src || "/preview-" + image + ".webp"}
              alt=""
              onError={() => {
                if (src) {
                  clearPhoto();
                  report("This picture could not be opened.");
                }
              }}
            />
            <div>
              <small>{location}</small>
              <strong>{name.trim() || title}</strong>
              <span>{action}　→</span>
            </div>
          </div>
          <div className="demo-kinds">
            {samples.map(([kind], i) => (
              <button
                key={kind}
                aria-pressed={sample === i}
                onClick={() => {
                  change(i);
                  colour(i);
                  clearPhoto();
                }}
              >
                {kind}
              </button>
            ))}
          </div>
          <label>
            Business or professional name
            <input
              maxLength={38}
              placeholder={title}
              value={name}
              onChange={(e) => rename(e.target.value)}
            />
          </label>
          <div className="demo-tools">
            {inks.map(([label, ink], i) => (
              <button
                className="demo-ink"
                aria-pressed={i === tone}
                aria-label={label + " accent"}
                style={{ "--ink": ink }}
                onClick={() => colour(i)}
                key={label}
              />
            ))}
            <input
              ref={pick}
              hidden
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label="Sample website photo"
              onChange={(e) => replace(e.target.files[0])}
            />
            <button onClick={() => pick.current.click()}>Change photo</button>
            <button onClick={reset}>Reset</button>
          </div>
          {error && <p role="alert">{error}</p>}
          <p>Sample only. Your edits and photos stay in this tab.</p>
        </div>
      </div>
    </article>
  );
}
