import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { api } from "./src/store.js";
const { headers } = JSON.parse(
  readFileSync(new URL("./vercel.json", import.meta.url)),
);
const get = (path) =>
  Object.fromEntries(
    headers
      .filter((x) => x.source === "/(.*)" || x.source === path)
      .flatMap((x) => x.headers.map((h) => [h.key, h.value])),
  );
for (const path of ["/", "/sites/sample", "/admin", "/client"]) {
  const h = get(path),
    csp = h["Content-Security-Policy"];
  assert.equal(h["X-Content-Type-Options"], "nosniff");
  assert.equal(h["Referrer-Policy"], "no-referrer");
  assert.ok(
    csp.includes("script-src 'self';") && csp.includes("object-src 'none'"),
  );
  if (["/admin", "/client"].includes(path)) {
    assert.ok(csp.includes("frame-ancestors 'none'"));
    assert.match(h["Cache-Control"], /no-store/);
  } else assert.ok(csp.includes("frame-ancestors 'self'"));
}
global.fetch = async (url, opts) => {
  assert.equal(opts.cache, "no-store");
  assert.equal(opts.redirect, "error");
  assert.equal(opts.referrerPolicy, "no-referrer");
  return Response.json([]);
};
await api("drafts", "test-session");
