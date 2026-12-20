import assert from "node:assert/strict";
import handler from "./api/launch.js";
const slug = "sample",
  reference = "NS-sample-invoice01";
let owner = false,
  access = true,
  paid = false,
  verified = false,
  mapped = false,
  init = 0;
Object.assign(process.env, {
  NETASH_VERCEL_PROJECT: "test",
  NETASH_VERCEL_TOKEN: "mock",
  PAYSTACK_SECRET_KEY: "sk_test_mock",
  NETASH_HOSTING_INVOICES: JSON.stringify({
    sample: { id: "invoice01", kes: 2500, label: "Hosting test" },
  }),
});
global.fetch = async (url, opt) => {
  const r = (data, status = 200) =>
    new Response(JSON.stringify(data), { status });
  if (url.includes("studio_access")) return r(owner ? [{}] : []);
  if (url.includes("studio_drafts")) return r(access ? [{}] : []);
  if (url.includes("studio_live")) return r([{ slug }]);
  if (url.endsWith("/auth/v1/user"))
    return r({
      email: "test@example.invalid",
      email_confirmed_at: "2026-01-01",
    });
  if (url.includes("studio_domain_site")) return r(null);
  if (url.includes("studio_domains")) {
    if (opt.method === "POST") mapped = true;
    return r([]);
  }
  if (url.includes("paystack.co/transaction/verify"))
    return paid
      ? r({
          status: true,
          data: {
            domain: "test",
            currency: "KES",
            reference,
            status: "success",
            amount: paid === "wrong" ? 100 : 250000,
          },
        })
      : r({ message: "Transaction reference not found" }, 404);
  if (url.includes("paystack.co/transaction/initialize")) {
    init++;
    assert.equal(JSON.parse(opt.body).amount, 250000);
    return r({
      status: true,
      data: {
        reference,
        authorization_url: "https://checkout.paystack.com/mock",
      },
    });
  }
  if (url.includes("/config?")) return r({misconfigured:false});
  if (url.includes("api.vercel.com/"))
    return r({ verified, name: "my.example" });
  throw Error("Unexpected request");
};
async function run(action, extra = {}) {
  const res = {
    setHeader() {},
    status(n) {
      this.code = n;
      return this;
    },
    json(x) {
      this.data = x;
    },
  };
  await handler(
    {
      method: "POST",
      headers: { authorization: "Bearer fake" },
      body: { slug, action, reference, domain: "my.example", ...extra },
    },
    res,
  );
  return res;
}
access = false;
assert.equal((await run("status")).code, 403);
access = true;
assert.equal((await run("status")).data.state, "unpaid");
assert.equal(
  (await run("checkout", { amount: 1 })).data.url,
  "https://checkout.paystack.com/mock",
);
paid = "wrong";
assert.equal((await run("status")).data.state, "unconfirmed");
paid = true;
assert.equal((await run("status")).data.state, "test payment");
assert.equal((await run("checkout")).code, 409);
assert.equal(init, 1);
assert.equal((await run("connect")).code, 403);
owner = true;
assert.equal((await run("connect")).code, 200);
assert.equal(mapped, false);
verified = true;
assert.equal((await run("connect")).code, 200);
assert.equal(mapped, true);
assert.equal((await run("connect", { domain: "netash.co.ke" })).code, 400);
console.log(
  "PASS access, invoice amount, verification mismatch, repeat payment, domain verification and owner-only routing",
);
