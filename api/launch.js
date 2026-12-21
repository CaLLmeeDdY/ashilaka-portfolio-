import { call, verify, permit, activate } from "../src/paidHosting.js";
import { validHost, mobile } from "../src/hostnames.js";
import { connect, search } from "../src/hostingServer.js";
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
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private,no-store");
  if (process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_GIT_COMMIT_REF === 'paystack-test') {
    const raw=(process.env.PAYSTACK_SECRET_KEY||"").trim();
    const key=raw.replace(/^PAYSTACK_SECRET_KEY\s*=\s*/,"").replace(/^(['"])(.*)\1$/,"$2").trim();
    if (!/^sk_test_[A-Za-z0-9_-]+$/.test(key)) return res.status(409).json({message:!raw?"No Paystack key configured in this preview.":key.startsWith("pk_")?"Public key supplied instead of test secret.":key.startsWith("sk_live_")?"Live key rejected in preview.":"Invalid test key format. Use only the Paystack test secret."});
    if (req.body?.action === "stk") return res.status(403).json({message:"Use Simulate M-Pesa on this test deployment."});
    process.env.PAYSTACK_SECRET_KEY=key;
    if (req.method === 'GET' && req.query?.sandbox==='mpesa') {
      const ref='NS-demo-20261220-84751';
      res.setHeader("X-Robots-Tag","noindex");
      try {
        const r=await call("https://api.paystack.co/transaction/verify/"+ref,key);
        const d=r.data?.data;
        const verified=r.ok && r.data?.status===true && d?.domain==="test" && d.reference===ref && d.amount===10000 && d.currency==="KES" && d.status==="success" && d.channel==="mobile_money";
        const reason=[401,403].includes(r.status)?"Provider refused test credentials":r.status===404?"Reference missing":r.ok?"Check amount, channel, currency, mode and payment status":"Provider did not verify this reference";
        return res.status(200).json({sandbox:true,reference:ref,http:r.status,verified,check:verified?"Verified KES 100 mobile money":reason});
      } catch {return res.status(200).json({verified:false,check:"No usable provider response"})}
    }
  }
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
    const [published] = await api("live?select=slug,rev&slug=eq." + slug);
    const live = !!published;
    const configured = !!(owner && project && key);
    if (action === "search") {
      if (!validHost(domain)) return fail("Enter a valid domain.");
      return res.status(200).json(await search(domain));
    }
    if (["connect", "finish", "dns"].includes(action)) {
      if (!owner || !configured || !live)
        return fail("Publish and configure Vercel first.", 403);
      if (!validHost(domain)) return fail("Choose another domain.");
      const answer = await connect({
        call,
        domain,
        slug,
        token,
        key,
        team,
        project,
        action,
        expected: req.body.expected,
      });
      return answer.error
        ? fail(answer.error, 409)
        : res.status(200).json(answer);
    }
    const secret = process.env.PAYSTACK_SECRET_KEY;
    const payments = /^sk_(test|live)_/.test(secret || "");
    const test = payments && secret.startsWith("sk_test_");
    const legacy = invoice(slug);
    const path = "hosting_orders?slug=eq." + slug + "&active=eq.true";
    const [offer] = legacy ? [] : await api(path, token);
    const order =
      legacy ||
      (offer
        ? {
            ref: "NS-" + offer.id,
            kes: offer.kes,
            label: offer.label,
            domain: offer.domain,
            included: offer.domain === "netash.co.ke",
            test: offer.sandbox,
            automatic: !!offer.setup_hash,
            finished: !!offer.setup_done,
          }
        : null);
    const stk = payments && process.env.NETASH_MPESA_STK === "enabled";
    if (action === "practice") {
      if (!owner || !payments || !test)
        return fail("A Studio owner and test credentials are required.", 403);
      if (order)
        return fail(
          "An invoice is already active. Check it before continuing.",
          409,
        );
      if (!(await api("drafts?select=slug&slug=eq." + slug, token)).length)
        return fail("Save a project first.", 409);
      await api("hosting_orders", token, {
        slug,
        kes: 100,
        label: "Practice checkout · included NETASH link",
        domain: "netash.co.ke",
        sandbox: true,
      });
      return res.status(200).json({
        message: "Practice invoice ready. Use Paystack test details only.",
      });
    }
    if (action === "offer") {
      if (!owner || !payments)
        return fail("Owner and payment configuration required.", 403);
      const { kes, label } = req.body;
      if (
        order ||
        !validHost(domain) ||
        !Number.isInteger(kes) ||
        kes < 1 ||
        kes > 1000000 ||
        typeof label !== "string" ||
        label.trim().length < 2 ||
        label.length > 100 ||
        req.body.test !== test
      )
        return fail(
          "Check domain, amount, environment or existing invoice.",
          409,
        );
      const [draft] = await api(
        "drafts?select=domain:body->>domainRequest&slug=eq." + slug,
        token,
      );
      if (draft?.domain !== domain)
        return fail(
          "Save the preferred domain before issuing the invoice.",
          409,
        );
      const auto = req.body.automatic === true;
      if (
        auto &&
        (!configured ||
          test ||
          !published?.rev ||
          req.body.rev !== published.rev ||
          req.body.owned !== true)
      )
        return fail(
          "Publish and confirm an owned domain with live providers first.",
          409,
        );
      await api("hosting_orders", token, {
        slug,
        kes,
        label: label.trim(),
        domain,
        sandbox: test,
        ...(auto ? permit(published.rev) : {}),
      });
      return res
        .status(200)
        .json({ message: "Invoice ready for this project." });
    }
    if (action === "status") {
      let state = null;
      if (order) {
        state = "unconfirmed";
        if (payments && order.test === test)
          try {
            state = await verify(order);
          } catch {}
      }
      const mapped =
        validHost(domain) &&
        (await api("/rest/v1/rpc/studio_domain_site", null, {
          hostname: domain,
        })) === slug;
      return res.status(200).json({
        live,
        configured,
        order,
        state,
        stk,
        simulate: test && payments,
        payments,
        test,
        mapped,
        rev: owner ? published?.rev : undefined,
      });
    }
    if (!payments || !order || order.test !== test || order.ref !== reference)
      return fail("Refresh the invoice and payment settings.", 409);
    if (action === "retire") {
      if (!owner || !offer) return fail("Owner-managed invoice required.", 403);
      const state = await verify(order);
      if (state === "pending")
        return fail("Reconcile the pending payment first.", 409);
      await api(path + "&id=eq." + offer.id, token, { active: false }, "PATCH");
      return res.status(200).json({
        message: "Invoice archived. Keep the reference for reconciliation.",
      });
    }
    if (order.domain && !order.included) {
      const [saved] = await api(
        "drafts?select=domain:body->>domainRequest&slug=eq." + slug,
        token,
      );
      if (
        saved?.domain !== order.domain ||
        (order.automatic && offer.setup_rev !== published?.rev)
      )
        return fail(
          "The domain or publication changed. Request owner review.",
          409,
        );
    }
    if (action === "activate") {
      if (!order.automatic || order.test || domain !== order.domain)
        return fail("Approved live setup required.", 403);
      return res.status(200).json(await activate(offer.id));
    }
    if (action === "simulate" || action === "stk") {
      const sandbox = action === "simulate";
      if (sandbox !== order.test)
        return fail("The payment mode changed. Refresh the invoice.", 409);
      if (order.included && !order.test)
        return fail("Test invoice required.", 409);
      const phone = sandbox ? "254710000000" : mobile(req.body.phone);
      if (
        (!sandbox && !stk) ||
        !phone ||
        (!sandbox && phone === "254710000000") ||
        req.body.confirmed !== true ||
        req.body.kes !== order.kes
      )
        return fail("Check mobile number, invoice and STK activation.");
      if ((await verify(order)) !== "unpaid")
        return fail("Payment already started. Refresh status.", 409);
      const user = await api("/auth/v1/user", token);
      if (!user.email || !user.email_confirmed_at)
        return fail("A verified email is required.", 403);
      const response = await call("https://api.paystack.co/charge", secret, {
        email: user.email,
        reference,
        amount: order.kes * 100,
        currency: "KES",
        mobile_money: { phone: "+" + phone, provider: "mpesa" },
      });
      if (
        !response.ok ||
        !response.data.status ||
        response.data.data?.reference !== reference ||
        response.data.data.status === "failed"
      )
        return fail(
          "Paystack did not confirm the request. Check payment status and confirm M-Pesa is enabled on your Paystack account.",
          409,
        );
      return res.status(200).json({
        message: sandbox
          ? "Simulation sent. Checking the result with Paystack."
          : "Check your phone. Only approve the displayed amount and recipient. Waiting for provider confirmation.",
      });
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
        callback_url:
          "https://netash.co.ke/" +
          (owner ? "admin" : "client") +
          "?payment=return&site=" +
          slug,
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
