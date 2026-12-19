import assert from "node:assert/strict";
import { publicCopy } from "./src/publication.js";
const d = {
  first: "Shop",
  email: "private",
  phone: "private",
  chat: "private",
  payment: "Till",
  merchant: "private",
  recipient: "private",
  social: [],
  extra: [],
  blocks: [
    { type: "Shop", items: [["Cup", "Large", "250", "", "", "private"]] },
    { type: "FAQ", hidden: true, items: [["Unreleased", "private"]] },
    { type: "Rooms", items: [["Room", "Suite", "123", "", "private"]] },
    { type: "Links", items: [["Book", "private"]] },
  ],
};
const demo = publicCopy({ ...d, demo: true });
assert.equal(JSON.stringify(demo).includes("private"), false);
assert.equal(demo.blocks.length, 2);
assert.equal(demo.blocks[0].items[0][2], "250");
assert.equal(demo.payment, "Off");
assert.deepEqual(publicCopy(demo), demo);
const normal = publicCopy(d);
assert.equal(normal.blocks.length, 3);
assert.equal(normal.merchant, d.merchant);
assert.equal(d.blocks.length, 4);
assert.equal(d.blocks[0].items[0][5], "private");
const root = publicCopy({
  hidden: ["projects", "about"],
  photos: ["private"],
  work: "private",
  about: "private",
  title: "private",
  more: "private",
});
assert(!JSON.stringify(root).includes("private"));
console.log("PASS publication filters and draft preservation");

const imported = {
  ...d,
  design: "Visual",
  visual: {
    nodes: [
      {
        tag: "h1",
        children: ["Original title", 1],
        edit: { text: { 0: "New title" } },
      },
      { tag: "img", a: { src: "old.jpg" }, edit: { photo: "new.jpg" } },
    ],
  },
};
const visual = publicCopy(imported);
assert.deepEqual(visual.visual.nodes[0].children, ["New title", 1]);
assert.equal(visual.visual.nodes[1].a.src, "new.jpg");
assert.equal(imported.visual.nodes[0].children[0], "Original title");
assert.equal(JSON.stringify(visual).includes("old.jpg"), false);
