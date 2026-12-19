import { api } from "../src/store.js";
function invoice(slug) {
  const key = process.env.PAYSTACK_SECRET_KEY;
  const offer = JSON.parse(process.env.NETASH_HOSTING_INVOICES || "{}")[slug];
  if (!offer || !key) return null;
  const { id, kes, label } = offer;
  if (
    !/^sk_(test|live)_/.test(key) ||
    typeof id !== "string" ||
    !/^([A-Za-z0-9-]{8,40})$/.test(id) ||
    !Number.isSafeInteger(kes) ||
    kes < 1 ||
    kes > 1000000 ||
    typeof label !== "string" ||
    !label.trim() ||
    label.length > 100
  )
    throw Error();
  return {
    ref: "NS-" + slug + "-" + id,
    kes,
    label,
    test: key.startsWith("sk_test_"),
  };
}
async function call(url, key, body) {
  const r = await fetch(url, {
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
async function verify(order) {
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
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private,no-store");
  const fail = (message, code = 400) => res.status(code).json({ message });
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (req.method !== "POST") return fail("POST required", 405);
  if (!token) return fail("Sign in.", 401);
  const { slug, action, domain, reference } = req.body || {};
  if (typeof slug !== "string" || !/^[a-z0-9][a-z0-9-]{1,48}$/.test(slug))
    return fail("Invalid project.");
  const {
    NETASH_VERCEL_TOKEN: key,
    NETASH_VERCEL_PROJECT: project,
    NETASH_VERCEL_TEAM: team,
  } = process.env;
  try {
    const owner = (await api("access?select=account", token)).length > 0;
    if (
      !owner &&
      !(await api("drafts?select=slug&slug=eq." + slug, token)).length
    )
      return fail("Project access required.", 403);
    const live = !!(await api("live?select=slug&slug=eq." + slug)).length;
    const configured = !!(owner && project && key);
    if (action === "connect") {
      if (!owner || !configured || !live)
        return fail("Publish first and configure Vercel as the owner.", 403);
      if (
        typeof domain !== "string" ||
        domain.length > 253 ||
        !/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain) ||
        /(^|\.)(netash\.co\.ke|vercel\.app)$/.test(domain)
      )
        return fail("Choose another domain.");
      const routes = await api(
        "domains?select=slug&domain=eq." + domain,
        token,
      );
      if (routes.length && routes[0].slug !== slug)
        return fail("This hostname belongs to another project.", 409);
      const suffix = team ? "?teamId=" + encodeURIComponent(team) : "";
      const path = "/projects/" + encodeURIComponent(project) + "/domains";
      let result = await call(
        "https://api.vercel.com/v9" + path + "/" + domain + suffix,
        key,
      );
      if (result.status === 404)
        result = await call("https://api.vercel.com/v10" + path + suffix, key, {
          name: domain,
        });
      if (!result.ok || result.data.name !== domain || result.data.redirect)
        return fail(
          "Check the production project and domain settings in Vercel.",
          409,
        );
      if (result.data.verified !== true)
        return res
          .status(200)
          .json({
            message:
              "Added to Vercel. Complete the ownership check under Domains, then connect again.",
          });
      if (!routes.length) await api("domains", token, { slug, domain });
      return res
        .status(200)
        .json({
          message:
            "Mapped in Studio. Check DNS and HTTPS in Vercel before sharing.",
        });
    }
    const order = invoice(slug);
    if (action === "status") {
      const state = order ? await verify(order) : null;
      return res.status(200).json({ live, configured, order, state });
    }
    if (action !== "checkout" || !order || order.ref !== reference)
      return fail("Refresh your invoice first.", 409);
    if ((await verify(order)) !== "unpaid")
      return fail(
        "An attempt already exists. Check its status before paying again.",
        409,
      );
    const user = await api("/auth/v1/user", token);
    if (!user.email || !user.email_confirmed_at)
      return fail("A verified email is required.", 403);
    const r = await call(
      "https://api.paystack.co/transaction/initialize",
      process.env.PAYSTACK_SECRET_KEY,
      {
        reference: order.ref,
        amount: order.kes * 100,
        currency: "KES",
        email: user.email,
        metadata: JSON.stringify({ project: slug, invoice: order.ref }),
        callback_url: "https://netash.co.ke/admin?payment=return",
      },
    );
    if (!r.ok || !r.data.status || r.data.data?.reference !== order.ref)
      return fail(
        "Checkout unavailable. Refresh invoice status before retrying.",
        409,
      );
    const address = new URL(r.data.data.authorization_url);
    if (address.origin !== "https://checkout.paystack.com") throw Error();
    return res.status(200).json({ url: address.href });
  } catch {
    return fail(
      "Could not verify the project or provider. Refresh before trying again.",
      503,
    );
  }
}
