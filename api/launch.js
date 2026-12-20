import {validHost,mobile} from '../src/hostnames.js'
import {connect,search} from '../src/hostingServer.js'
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
  if (req.query?.sandbox === 'mpesa' && process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_GIT_COMMIT_REF === 'paystack-test') {
    const key = process.env.PAYSTACK_SECRET_KEY
    const order = {ref:'NS-demo-20261220-84751',kes:100,test:true}
    const page = (status,ready=false) => {
      res.setHeader('Content-Type','text/html; charset=utf-8')
      res.setHeader('X-Robots-Tag','noindex')
      return res.status(200).send(`<!doctype html><title>NETASH | Payment check</title><meta name="viewport" content="width=device-width"><style>body{background:#071523;color:#effaff;font:18px system-ui;max-width:32rem;margin:12vh auto;padding:2rem}b{color:#55edce}button,a{display:inline-block;padding:1rem;background:#55edce;color:#071523;border:0;border-radius:10px;font:inherit;margin:1rem 0}</style><b>NETASH STUDIO · TEST ONLY</b><h1>KES 100 · M-PESA</h1><p>Paystack simulator · No client invoice or real funds</p><p>${status}</p>${ready?'<form method="post"><button>Run simulated payment</button></form>':''}<a href="?sandbox=mpesa">Check payment</a>`)
    }
    if (!key) return page('Test secret missing from this deployment.')
    if (!/^sk_test_[a-zA-Z0-9]+$/.test(key)) return page('Stopped. Expected a test secret only.')
    try {
      const state=await verify(order)
      if (state!=='unpaid') return page(state==='test payment'?'Verified · Test payment successful · '+order.ref:'Pending or declined. Check Paystack.')
      if(req.method!=='POST') return page('Ready for a single simulation.',true)
      if(req.headers['sec-fetch-site']!=='same-origin')return res.status(403).end()
      const charge=await call('https://api.paystack.co/charge',key,{email:'studio-test@netash.co.ke',reference:order.ref,amount:10000,currency:'KES',mobile_money:{phone:'+254710000000',provider:'mpesa'}})
      if(!charge.ok||!charge.data.status||charge.data.data?.reference!==order.ref)return page('Simulation not confirmed. HTTP '+Number(charge.status)+' · '+String(charge.data.message||'').replace(/\b\w{22,}\b/g,'[hidden]').replace(/[^a-zA-Z0-9 .,:'_-]/g,'').slice(0,180))
      return page('Simulation submitted. Check payment to verify.')
    }catch{return page('Could not verify through Paystack. Check the test secret and provider status.')}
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
    const live = !!(await api("live?select=slug&slug=eq." + slug)).length;
    const configured = !!(owner && project && key);
    if(action==='search'){
      if(!validHost(domain))return fail('Enter a valid domain.')
      return res.status(200).json(await search(domain))
    }
    if(['connect','finish','dns'].includes(action)){
      if(!owner||!configured||!live)return fail('Publish and configure Vercel first.',403)
      if(!validHost(domain))return fail('Choose another domain.')
      const answer=await connect({call,domain,slug,token,key,team,project,action,expected:req.body.expected})
      return answer.error?fail(answer.error,409):res.status(200).json(answer)
    }
    const secret=process.env.PAYSTACK_SECRET_KEY
    const payments=/^sk_(test|live)_/.test(secret||'')
    const test=payments&&secret.startsWith('sk_test_')
    const legacy=invoice(slug)
    const path='hosting_orders?slug=eq.'+slug+'&active=eq.true'
    const [offer]=legacy?[]:await api(path,token)
    const order=legacy||(offer?{ref:'NS-'+offer.id,kes:offer.kes,label:offer.label,domain:offer.domain,test:offer.sandbox}:null)
    const stk=payments&&process.env.NETASH_MPESA_STK==='enabled'
    if(action==='offer'){
      if(!owner||!payments)return fail('Owner and payment configuration required.',403)
      const {kes,label}=req.body
      if(order||!validHost(domain)||!Number.isInteger(kes)||kes<1||kes>1000000||typeof label!=='string'||label.trim().length<2||label.length>100||req.body.test!==test)return fail('Check domain, amount, environment or existing invoice.',409)
      const [draft]=await api('drafts?select=domain:body->>domainRequest&slug=eq.'+slug,token)
      if(draft?.domain!==domain)return fail('Save the preferred domain before issuing the invoice.',409)
      await api('hosting_orders',token,{slug,kes,label:label.trim(),domain,sandbox:test})
      return res.status(200).json({message:'Invoice ready for this project.'})
    }
    if(action==='status'){
      let state=null
      if(order){
        state='unconfirmed'
        if(payments&&order.test===test)try{state=await verify(order)}catch{}
      }
      const mapped=validHost(domain)&&await api('/rest/v1/rpc/studio_domain_site',null,{hostname:domain})===slug
      return res.status(200).json({live,configured,order,state,stk,payments,test,mapped})
    }
    if(!payments||!order||order.test!==test||order.ref!==reference)return fail('Refresh the invoice and payment settings.',409)
    if(action==='retire'){
      if(!owner||!offer)return fail('Owner-managed invoice required.',403)
      const state=await verify(order)
      if(state==='pending')return fail('Reconcile the pending payment first.',409)
      await api(path+'&id=eq.'+offer.id,token,{active:false},'PATCH')
      return res.status(200).json({message:'Invoice archived. Keep the reference for reconciliation.'})
    }
    if(action==='stk'){
      const phone=mobile(req.body.phone)
      if(!stk||!phone||req.body.confirmed!==true||req.body.kes!==order.kes)return fail('Check mobile number, invoice and STK activation.')
      if(await verify(order)!=='unpaid')return fail('Payment already started. Refresh status.',409)
      const user=await api('/auth/v1/user',token)
      if(!user.email||!user.email_confirmed_at)return fail('A verified email is required.',403)
      const response=await call('https://api.paystack.co/charge',secret,{email:user.email,reference,amount:order.kes*100,currency:'KES',mobile_money:{phone,provider:'mpesa'}})
      if(!response.ok||!response.data.status||response.data.data?.reference!==reference||response.data.data.status==='failed')return fail('Prompt not confirmed. Check payment status before retrying.',409)
      return res.status(200).json({message:'Check your phone. Only approve the displayed amount and recipient. Waiting for provider confirmation.'})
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
