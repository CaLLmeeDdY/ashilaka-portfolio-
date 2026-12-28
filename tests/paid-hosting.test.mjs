import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { createHmac } from "node:crypto";
import handler from "../api/launch.js";
import webhook from "../api/hosting-webhook.js";
import { activate } from "../src/paidHosting.js";
const id = "e0e0e0e0-0000-4000-8000-000000000001",
  reference = "NS-" + id;
function response() {
  return {
    setHeader() {},
    status(c) {
      this.code = c;
      return this;
    },
    json(data) {
      this.data = data;
    },
    end() {},
  };
}
const reply = (v, status = 200) => new Response(JSON.stringify(v), { status });
test("included address • owner practice, locked KES amount and client return", async () => {
  const prev = global.fetch;
  process.env.NETASH_STAGE_SERVICE_KEY = 'fixture';
  let reserved=false, calls=0;
  let owner = false,
    orders = [];
  process.env.PAYSTACK_SECRET_KEY = "sk_test_fixture";
  global.fetch = async (url, opts) => {
    if (url.endsWith('/netash_limit')) return reply(true);
    if (url.endsWith('/netash_reserve')) {
      assert.equal(JSON.parse(opts.body).minor,10000);
      if (reserved) return reply(false);
      reserved=true;
      return reply(true);
    }
    if (url.includes("studio_access")) return reply(owner ? [{}] : []);
    if (url.includes("studio_drafts")) return reply([{ slug: "example" }]);
    if (url.includes("studio_live")) return reply([]);
    if (url.includes("studio_hosting_orders")) {
      if (opts.method === "POST") orders.push({ id, ...JSON.parse(opts.body) });
      return reply(orders);
    }
    if (url.includes("transaction/verify")) return reply({}, 404);
    if (url.endsWith("/auth/v1/user"))
      return reply({ email: "test@example.org", email_confirmed_at: "yes" });
    if (url.includes("transaction/initialize")) {
      calls++;
      const data = JSON.parse(opts.body);
      assert.equal(data.amount, 10000);
      assert.equal(
        data.callback_url,
        "https://staging.invalid/client?payment=return&site=example",
      );
      return reply({
        status: true,
        data: {
          reference,
          authorization_url: "https://checkout.paystack.com/test",
        },
      });
    }
    throw Error(url);
  };
  async function run(action) {
    const r = response();
    await handler(
      {
        method: "POST",
        socket:{remoteAddress:'127.0.0.1'},
        headers: { authorization: "Bearer mock", 'content-type':'application/json' },
        body: { slug: "example", action, reference, kes: 5 },
      },
      r,
    );
    return r;
  }
  try {
    assert.equal((await run("practice")).code, 403);
    owner = true;
    process.env.PAYSTACK_SECRET_KEY = "sk_live_fixture";
    assert.equal((await run("practice")).code, 403);
    process.env.PAYSTACK_SECRET_KEY = "sk_test_fixture";
    assert.equal((await run("practice")).code, 200);
    assert.equal((await run("practice")).code, 409);
    assert.equal(orders[0].kes, 100);
    owner = false;
    const pair=await Promise.all([run("checkout"),run("checkout")]);
    assert.deepEqual(pair.map(r=>r.code).sort(),[200,409]);
    assert.equal(calls,1);
    assert.equal((await run("activate")).code, 403);
  } finally {
    global.fetch = prev;
  }
});
test("signed event requires fresh provider match and approved scope, no duplicate routing", async () => {
  const prev = global.fetch;
  Object.assign(process.env, {
    PAYSTACK_SECRET_KEY: "sk_live_fixture",
    NETASH_VERCEL_TOKEN: "mock",
    NETASH_VERCEL_PROJECT: "mock",
    PAYSTACK_WEBHOOK_SECRET: "hook_fixture",
  });
  let mapped = 0,
    amount = 1,
    ready = false,
    writes = 0;
  const domain = "mysite.co.ke";
  global.fetch = async (url, opt) => {
    if (url.includes("studio_host_step")) {
      const op = JSON.parse(opt.body).operation;
      if (op === "map") mapped++;
      return reply(
        mapped ? { done: true } : { slug: "sample", domain, kes: 100 },
      );
    }
    if (url.includes("/verify/"))
      return reply({
        status: true,
        data: {
          amount,
          currency: "KES",
          domain: "live",
          reference,
          status: "success",
        },
      });
    if (url.includes("/config?")) return reply({ misconfigured: !ready });
    if (url.includes("vercel.com")) {
      writes++;
      return reply({ name: domain, verified: true });
    }
    throw Error(url);
  };
  async function send(correct = true, mode = "live") {
    const bytes = Buffer.from(
      JSON.stringify({
        event: "charge.success",
        data: { reference, domain: mode },
      }),
    );
    const req = Readable.from([bytes]),
      r = response();
    req.method = "POST";
    req.headers = {
      "x-paystack-signature": createHmac(
        "sha512",
        correct ? "hook_fixture" : "invalid",
      )
        .update(bytes)
        .digest("hex"),
    };
    await webhook(req, r);
    return r.code;
  }
  try {
    assert.equal(await send(false), 401);
    assert.equal(await send(true, "test"), 200);
    assert.equal(await send(), 503);
    assert.equal(writes, 0);
    amount = 10000;
    assert.equal(await send(), 200);
    assert.equal(mapped, 0);
    ready = true;
    assert.equal(await send(), 200);
    assert.equal(mapped, 1);
    assert.equal(await send(), 200);
    await activate(id);
    assert.equal(mapped, 1);
    assert.equal(writes, 2);
  } finally {
    global.fetch = prev;
  }
});

