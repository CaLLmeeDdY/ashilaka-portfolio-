import {bounded} from './bounded.js';
import { createHmac, createHash, randomUUID } from "node:crypto";
import { api } from "./store.js";
import { connect } from "./hostingServer.js";
import { validHost } from "./hostnames.js";
export async function call(url, key, body) {
  const r = await bounded(url, {
    method: body ? "POST" : "GET",
    redirect: "error",
    headers: {
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(8000),
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: r.status, ok: r.ok, data: await r.json() };
}
export async function verify(order) {
  const r = await call(
    "https://api.paystack.co/transaction/verify/" + order.ref,
    process.env.PAYSTACK_SECRET_KEY,
  );
  if (
    r.status === 404 ||
    (r.status === 400 &&
      /not found|invalid transaction reference/i.test(r.data.message || ""))
  )
    return "unpaid";
  const d = r.data.data;
  if (
    !r.ok ||
    !r.data.status ||
    !d ||
    d.reference !== order.ref ||
    d.domain !== (order.test ? "test" : "live") ||
    d.amount !== order.kes * 100 ||
    d.currency !== "KES"
  )
    throw Error();
  return d.status === "success"
    ? order.test
      ? "test payment"
      : "paid"
    : "pending";
}

function capability(id) {
  return createHmac("sha256", process.env.PAYSTACK_SECRET_KEY)
    .update("netash-host-v1/" + id)
    .digest("hex");
}
export function permit(rev) {
  const id = randomUUID();
  return {
    id,
    setup_rev: rev,
    setup_hash: createHash("sha256").update(capability(id)).digest("hex"),
  };
}
export async function activate(invoice) {
  const {
    NETASH_VERCEL_TOKEN: key,
    NETASH_VERCEL_PROJECT: project = process.env.VERCEL_PROJECT_ID,
    NETASH_VERCEL_TEAM: team,
    PAYSTACK_SECRET_KEY: secret,
  } = process.env;
  if (
    !key ||
    !project ||
    !secret?.startsWith("sk_live_") ||
    !/^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/.test(
      invoice,
    )
  )
    return { message: "Automatic connection is unavailable." };
  const lease = randomUUID();
  const step = (operation) =>
    api("/rest/v1/rpc/studio_host_step", null, {
      invoice,
      proof: capability(invoice),
      operation,
      lease,
    });
  const o = await step("claim");
  if (!o || o.blocked)
    return {
      message:
        "The invoice or approved project changed. Ask Edwin to review the connection.",
    };
  if (o.busy || o.done)
    return {
      message: o.busy
        ? "Connection is in progress."
        : "Setup finished. Refresh the address status.",
    };
  try {
    if (
      !validHost(o.domain) ||
      (await verify({ ref: "NS-" + invoice, kes: o.kes, test: false })) !==
        "paid"
    )
      return { message: "Waiting for verified live payment." };
    const r = await connect({
      call,
      domain: o.domain,
      slug: o.slug,
      key,
      team,
      project,
      action: "connect",
      automatic: async () => {
        if (!(await step("map"))?.done) throw Error("Setup changed");
      },
    });
    return { message: r.error || r.message, mapped: !!r.mapped };
  } finally {
    await step("unlock");
  }
}

