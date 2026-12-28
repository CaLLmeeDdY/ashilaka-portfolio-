import { createHmac, timingSafeEqual } from "node:crypto";
import { activate } from "../src/paidHosting.js";


function matches(digest, value) {
  return typeof value === "string" && /^[a-f0-9]{128}$/i.test(value) &&
    timingSafeEqual(digest, Buffer.from(value, "hex"));
}
function signed(headers, raw) {
  const secret = process.env.PAYSTACK_WEBHOOK_SECRET;
  if (secret?.startsWith("whsec_")) {
    const header = headers["paystack-signature"];
    if (typeof header !== "string") return false;
    const fields = header.split(",").map(f => f.trim());
    const times = fields.filter(f => f.startsWith("t="));
    if (times.length !== 1 || !/^t=\d{10}$/.test(times[0])) return false;
    const stamp = times[0].slice(2);
    if (Math.abs(Math.floor(Date.now()/1000) - Number(stamp)) > 300) return false;
    const expected = createHmac("sha512", secret).update(stamp+".").update(raw).digest();
    return fields.some(f=>matches(expected, /^v1=[^:]+:([a-f0-9]{128})$/i.exec(f)?.[1]));
  }
  const key = secret || process.env.PAYSTACK_SECRET_KEY;
  return !!key && matches(createHmac("sha512", key).update(raw).digest(), headers["x-paystack-signature"]);
}
export const config = { api: { bodyParser: false } };
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).end();
  try {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 524288) return res.status(413).end();
      chunks.push(Buffer.from(chunk));
    }
    const raw = Buffer.concat(chunks);
    if (!signed(req.headers,raw)) return res.status(401).end();
    if (process.env.VERCEL && process.env.PAYSTACK_SECRET_KEY?.startsWith("sk_live_")) return res.status(403).end();
    const { event, data } = JSON.parse(raw.toString());
    if (
      event === "charge.success" &&
      data?.domain === "live" &&
      typeof data.reference === "string"
    ) {
      if (data.reference.startsWith("NS-")) await activate(data.reference.slice(3));

    }
    return res.status(200).end();
  } catch {
    return res.status(503).end();
  }
}

