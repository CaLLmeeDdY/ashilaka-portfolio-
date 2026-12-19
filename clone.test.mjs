import { source, publicAddress } from "./api/clone.js";
import assert from "node:assert/strict";
for (const x of [
  "0.0.0.0",
  "10.2.3.4",
  "127.0.0.1",
  "169.254.169.254",
  "100.64.0.1",
  "172.31.0.1",
  "192.168.1.1",
  "::1",
  "224.0.0.1",
])
  assert.equal(publicAddress(x), false);
for (const x of [
  "http://example.com",
  "file:///tmp/doc",
  "https://127.0.0.1/",
  "https://user@example.com",
  "https://example.com:3000",
  "https://github.com/a/b/blob/main/test.js",
])
  assert.throws(() => source(x));
assert.equal(
  source("https://github.com/netash/example").url.href,
  "https://raw.githubusercontent.com/netash/example/HEAD/index.html",
);
assert.equal(
  source("https://github.com/netash/example/blob/main/docs/demo.html").url
    .pathname,
  "/netash/example/main/docs/demo.html",
);
console.log("PASS import URL restrictions and file mapping");
