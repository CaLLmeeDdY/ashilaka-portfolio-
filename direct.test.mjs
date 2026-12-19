import assert from "node:assert/strict";
import { changeOrder } from "./src/direct.js";
const a = { id: "a", items: [["A"], ["B"]] },
  b = { id: "b", items: [["C"]] },
  c = { id: "c", page: "menu", items: [] };
const sites = [a, b, c];
assert.deepEqual(changeOrder(sites, { block: "a", step: 1 }), [b, a, c]);
assert.equal(changeOrder(sites, { block: "b", to: "c" }), undefined);
assert.equal(changeOrder(sites, { block: "a", index: 0, step: -1 }), undefined);
assert.deepEqual(changeOrder(sites, { block: "a", index: 1, to: 0 })[0].items, [
  ["B"],
  ["A"],
]);
assert.deepEqual(
  changeOrder(sites, { block: "a", index: 1, action: "remove" })[0].items,
  [["A"]],
);
const copy = changeOrder(sites, { block: "a", action: "copy" })[1];
assert.notEqual(copy.id, a.id);
copy.items[0][0] = "Edited";
assert.equal(a.items[0][0], "A");
console.log(
  "PASS direct rearrangement, safe bounds, independent copy and page isolation",
);
