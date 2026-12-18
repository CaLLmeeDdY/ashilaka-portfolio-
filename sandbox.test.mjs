import handler from "./api/daraja.js";
import assert from "node:assert/strict";
const mock = {
  setHeader() {},
  status(n) {
    this.code = n;
    return this;
  },
  json(v) {
    return v;
  },
};
let admin = false;
global.fetch = async (url, opts) => {
  if (url.includes("studio_access"))
    return Response.json(admin ? [{ account: "test" }] : []);
  assert.ok(url.startsWith("https://sandbox.safaricom.co.ke/"));
  if (url.includes("oauth")) return Response.json({ access_token: "mock" });
  const payload = JSON.parse(opts.body);
  assert.equal(payload.Amount, 1);
  assert.equal(payload.PhoneNumber, "254700000000");
  return Response.json({ ResponseCode: "0" });
};
const req = {
  method: "POST",
  headers: {},
  body: { simulate: true, Amount: 90 },
};
await handler(req, mock);
assert.equal(mock.code, 401);
req.headers.authorization = "Bearer demo";
await handler(req, mock);
assert.equal(mock.code, 403);
admin = true;
delete process.env.DARAJA_SANDBOX_KEY;
await handler(req, mock);
assert.equal(mock.code, 503);
for (const [k, v] of Object.entries({
  KEY: "key",
  SECRET: "secret",
  PASSKEY: "pass",
  CALLBACK: "https://example.org/test",
  PHONE: "254700000000",
  SHORTCODE: "174379",
}))
  process.env["DARAJA_SANDBOX_" + k] = v;
const result = await handler(req, mock);
assert.equal(mock.code, 200);
console.log(result);
