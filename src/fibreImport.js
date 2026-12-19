// Convert the public fibre landing-page structure into ordinary editable Studio blocks.
export function fibrePage(doc, base) {
  if (
    !base ||
    new URL(base).hostname.replace(/^www\./, "") !== "savannafibre.co.ke" ||
    !doc.querySelector("#plansRowHome .plan-card") ||
    !doc.querySelector(".main-slider__title")
  )
    return null;
  const el = (s, node = doc) => node?.querySelector(s),
    all = (s, node = doc) => [...node.querySelectorAll(s)],
    txt = (node) =>
      node?.textContent.replace(/\s+/g, " ").trim().slice(0, 1500) || "",
    t = (s, node) => txt(el(s, node));
  function url(v) {
    if (!v) return "";
    try {
      const u = new URL(v, base);
      return u.origin === "https://savannafibre.co.ke" &&
        !u.username &&
        !u.password
        ? u.href
        : "";
    } catch {
      return "";
    }
  }
  const img = (s, node) => url(el(s, node)?.getAttribute("src"));
  const bg = (s, node) =>
    url(el(s, node)?.style.backgroundImage.match(/url\(["']?([^"')]+)/)?.[1]);
  const blocks = [];
  function add(part, title, items, description = "", type = "Feature") {
    if (items.length)
      blocks.push({
        part,
        id: crypto.randomUUID(),
        type,
        title,
        description,
        hidden: false,
        columns: Math.min(4, items.length),
        items: items.map((r) =>
          type === "Feature"
            ? [r[0], r[1] || "", r[2] || "", r[3] || "", ""]
            : r,
        ),
      });
  }
  const slides = all(".main-slider .swiper-slide").map((x) => [
    t(".main-slider__title", x),
    t(".main-slider__text", x),
    bg(".image-layer", x),
    t(".main-slider__sub-title", x),
  ]);
  if (!slides.length) return null;
  const [role, intro, portrait, location] = slides.shift();
  const name = el(".main-menu__logo img")?.alt || "Savanna Fibre";
  const logo = img(".main-menu__logo img");
  add(
    "mast",
    "Navigation",
    [
      [
        name,
        all(".main-menu__list>li>a").map(txt).filter(Boolean).join(" | ") ||
          "Home | About Us | Services | Selfcare | Blogs | Press | Contact",
        logo,
      ],
      [
        t(".main-menu__right-top") || "24Hrs Support",
        all(".main-menu a[href^='tel:']").map(txt).filter(Boolean).join("\n"),
      ],
    ],
    "Help line",
  );
  add("slides", "More slides", slides);
  add(
    "benefits",
    "Benefits",
    all(".why-choose-one__title").map((x) => [txt(x), ""]),
  );
  for (const group of ["Home", "Business"]) {
    const plans = all("#plansRow" + group + " .plan-card").map((x) => {
      const price =
        txt(x)
          .match(/(?:KES|KSh)\s*([\d,]+)/i)?.[1]
          .replaceAll(",", "") || "";
      return [
        t("h4", x),
        [t("p", x), ...all("li", x).map(txt)].join("\n"),
        price,
        img("img", x),
      ];
    });
    add("plans", group, plans, t(".plans-one .section-title__title"), "Menu");
  }
  add(
    "about",
    t(".about-one .section-title__title"),
    [
      [
        t(".about-one__text-1"),
        t(".about-one__text-2"),
        img(".about-one__img-1 img"),
        t(".about-one__btn"),
      ],
      [
        "",
        all(".about-one__points p").map(txt).join("\n"),
        img(".about-one__img-2 img"),
      ],
    ],
    t(".about-one .section-title__tagline"),
  );
  blocks.at(-1).items[1][0] = "Highlights";
  add(
    "promo",
    t(".save-money .section-title__title"),
    [
      [
        t(".save-money__bundal-price"),
        t(".save-money__bundal-text"),
        bg(".save-money-bg"),
        t(".save-money__btn"),
      ],
      [t(".save-money__text"), t(".save-money__video-text")],
    ],
    t(".save-money .section-title__tagline"),
  );
  add(
    "news",
    t(".news-one .section-title__title"),
    all(".news-one__single").map((x) => [
      t("h3", x),
      txt(all("p", x).at(-1)),
      img("img", x),
      t("p", x),
    ]),
    t(".news-one .section-title__tagline"),
  );
  add("coverage", t(".service-available__title"), [
    [
      t(".service-available button") || "Check availability",
      el(".service-available input")?.placeholder || "Enter address",
    ],
  ]);
  add(
    "foot",
    "Footer",
    [
      [name, t(".footer-widget__about-text-box"), logo],
      ...["links", "meet-us", "contact"].map((part, i) => {
        const parent = el(".footer-widget__" + part);
        return [
          t("h3", parent),
          parent
            ? all(
                ["li", ".footer-location-text", ".footer-contact-item"][i],
                parent,
              )
                .map(txt)
                .join("\n")
            : "",
        ];
      }),
    ].filter((x) => x[0]),
  );
  return {
    first: name,
    projectName: "Savanna Fibre · Private study",
    role,
    intro,
    location,
    portrait,
    hello: t(".main-slider__btn-box a") || "Check coverage",
    accent: "#f26522",
    background: "#ffffff",
    font: "System",
    gap: 60,
    radius: 16,
    design: "Fibre",
    layout: "Banner",
    kind: "Business",
    demo: true,
    services: [],
    social: [],
    extra: [],
    email: "",
    chat: "",
    about: "",
    seo: t("title"),
    description: el("meta[name=description]")?.content || intro,
    blocks,
  };
}
