// Only this copy can be sent to the public table. Preserve the editable source.
export function publicCopy(site) {
  const d = structuredClone(site);
  // The public document needs the edited copy, not its text revision history.
  if (d.design === "Visual" && d.visual) {
    for (const n of d.visual.nodes) {
      if (n.edit?.text) {
        n.children = n.children.map((v, i) =>
          typeof v === "string" ? (n.edit.text[i] ?? v) : v,
        );
        delete n.edit.text;
      }
      if (n.tag === "img" && n.edit?.photo) {
        n.a.src = n.edit.photo;
        delete n.edit.photo;
      }
    }
  } else delete d.visual;
  delete d.projectName;
  delete d.domainRequest;
  d.blocks = (d.blocks || []).filter((b) => !b.hidden && b.items.length);
  if (d.payment === "Off" || !d.payment || d.demo) {
    for (const k of ["merchant", "recipient", "reference"]) delete d[k];
    d.payment = "Off";
  }
  const groups = {
    projects: [
      "photos",
      "captures",
      "work",
      "version",
      "url",
      "button",
      "notes",
      "sha256",
      "testFlight",
      "hub",
    ],
    equipment: ["equipment"],
    experience: ["experience"],
    expertise: ["services", "serviceIntro"],
    about: ["title", "about", "more"],
  };
  for (const id of d.hidden || [])
    for (const k of groups[id] || []) delete d[k];
  if (!d.demo) return d;
  for (const k of [
    "chat",
    "phone",
    "email",
    "map",
    "github",
    "address",
    "hours", "url", "button", "notes", "sha256", "testFlight",
  ])
    delete d[k];
  d.social = [];
  d.extra = (d.extra || []).map(([title, copy, , image]) => [title, copy, "", image]);
  d.blocks = d.blocks.filter((b) => b.type !== "Links");
  for (const b of d.blocks)
    for (const row of b.items) {
      if (b.type === "Shop") row[5] = "";
      if (["Rooms", "Feature"].includes(b.type)) row[4] = "";
    }
  return d;
}
