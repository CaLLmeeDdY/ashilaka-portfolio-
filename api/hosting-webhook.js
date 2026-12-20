import { createHmac, timingSafeEqual } from "node:crypto";
import { activate } from "../src/paidHosting.js";
export const config = { api: { bodyParser: false } };
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).end();
  const key =
    process.env.PAYSTACK_WEBHOOK_SECRET || process.env.PAYSTACK_SECRET_KEY;
  const sig = req.headers["x-paystack-signature"];
  if (!key || typeof sig !== "string" || !/^[a-f0-9]{128}$/i.test(sig))
    return res.status(401).end();
  try {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 524288) return res.status(413).end();
      chunks.push(Buffer.from(chunk));
    }
    const raw = Buffer.concat(chunks);
    if (
      !timingSafeEqual(
        createHmac("sha512", key).update(raw).digest(),
        Buffer.from(sig, "hex"),
      )
    )
      return res.status(401).end();
    const { event, data } = JSON.parse(raw.toString());
    if (
      event === "charge.success" &&
      data?.domain === "live" &&
      typeof data.reference === "string" &&
      data.reference.startsWith("NS-")
    )
      await activate(data.reference.slice(3));
    return res.status(200).end();
  } catch {
    return res.status(503).end();
  }
}
