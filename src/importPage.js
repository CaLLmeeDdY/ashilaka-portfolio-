// Keep inert source HTML out of the draft. Only Studio data is saved.
export function extractDetails(doc, base, imageUrl, text) {
  const image = (el) =>
    imageUrl(
      el?.getAttribute("data-src") ||
        el?.getAttribute("data-lazy-src") ||
        el?.getAttribute("data-original") ||
        el?.getAttribute("srcset")?.split(",")[0].trim().split(/\s+/)[0] ||
        el?.getAttribute("src"),
      base,
    );
  const cover = doc.querySelector(
    ".swiper-slide:not(.swiper-slide-duplicate),.hero,[class*=hero-section],header",
  );
  const background = (el) => {
    const style = el?.getAttribute("style") || "";
    return imageUrl(
      style.match(
        /background(?:-image)?\s*:[^;]*?url\(\s*["']?([^"')]+)["']?\s*\)/i,
      )?.[1],
      base,
    );
  };
  const hero =
    background(cover) ||
    background(cover?.querySelector("[style*=background]")) ||
    background(doc.querySelector('[style*="background-image"]'));
  const heading = text(cover?.querySelector("h1,h2,h3"), 90);
  const sub = text(cover?.querySelector("p"), 300);
  const brand =
    doc.querySelector('meta[property="og:site_name"]')?.content ||
    text(doc.querySelector("title"), 90).split(/ [|–—-] /)[0];
  const social = imageUrl(
    doc.querySelector('meta[property="og:image"]')?.content,
    base,
  );
  doc
    .querySelectorAll(
      ".swiper-slide-duplicate,.slick-cloned,.owl-item.cloned,.preloader,.cookie-banner,[role=navigation],.navbar,.breadcrumb,dialog",
    )
    .forEach((x) => x.remove());
  for (const el of doc.querySelectorAll("img")) {
    const src = image(el);
    if (
      !src ||
      /(?:^|[\/_-])(icons?|logos?|shapes?|pixel|spinner|favicon)(?:[\/_-]|\.)/i.test(
        src,
      ) ||
      el.closest('[class*="logo"]') ||
      el.getAttribute("width") === "1"
    )
      el.remove();
    else {
      el.setAttribute("src", src);
      el.removeAttribute("data-src");
    }
  }
  for (const el of doc.querySelectorAll(
    "div[style*='background-image'],section[style*='background-image']",
  )) {
    const src = background(el);
    if (!src || src === hero || /shape|pattern|sprite|icon/i.test(src))
      continue;
    const img = el.ownerDocument.createElement("img");
    img.src = src;
    el.prepend(img);
  }
  // Preserve plan group labels, each plan's price, speed and benefits in a single card.
  const cards = doc.querySelectorAll(
    ".plan-card,.pricing-card,.package-card,.price-card,.pricing-plan,.tariff-card,[data-plan]",
  );
  const groups = new Map();
  for (const card of cards) {
    if (!doc.contains(card)) continue;
    const h = card.querySelector("h1,h2,h3,h4,h5,h6,.plan-name,.plan-title");
    if (!h) continue;
    const row = card.closest(
      ".plans-row,[role=tabpanel],.price-list,.package-list",
    );
    if (row && !groups.has(row)) {
      const group = (
        row.getAttribute("aria-label") ||
        row.id.replace(/^(plansRow|plans-|tab-)/i, "")
      ).replace(/[-_]/g, " ");
      if (group) {
        const title = doc.ownerDocument.createElement("h2");
        title.textContent = group + " plans";
        row.before(title);
      }
      groups.set(row, true);
    }
    const pic = card.querySelector("img");
    const name = text(h, 115);
    const details = [
      ...card.querySelectorAll("p,li,span,div,strong,h2,h3,h4,h5"),
    ]
      .filter(
        (x) =>
          x !== h &&
          !h.contains(x) &&
          !x.closest("button,a") &&
          !x.querySelector("div,p,li,span,strong,h2,h3,h4,h5,img"),
      )
      .map((x) => text(x, 200))
      .filter((x) => x && x !== name);
    const root = doc.ownerDocument.createElement("div");
    const title = doc.ownerDocument.createElement("h3");
    title.textContent = name;
    root.append(title);
    if (pic) root.append(pic);
    const desc = doc.ownerDocument.createElement("p");
    desc.textContent = [...new Set(details)].join(" · ");
    root.append(desc);
    card.replaceWith(root);
  }
  return { hero, heading, sub, brand, social };
}
export function pastedPage(dt) {
  const rich = dt.getData("text/html");
  if (rich && /<(p|h[1-6]|img|section|article|li)\b/i.test(rich)) return rich;
  const lines = dt
    .getData("text/plain")
    .split(/\n+/)
    .map((x) => x.trim())
    .filter(Boolean);
  const root = document.createElement("main");
  lines.slice(0, 450).forEach((line, i) => {
    const el = document.createElement(
      !i
        ? "h1"
        : line.length < 45 && i > 1 && lines[i + 1]?.length > 50
          ? "h2"
          : "p",
    );
    el.textContent = line;
    root.append(el);
  });
  return root.outerHTML;
}
