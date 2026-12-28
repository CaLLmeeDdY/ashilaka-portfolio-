import {guard,reserve} from '../server/guard.js'
// Owner-only sandbox diagnostics. All payment parameters come from server settings.
import { api } from "../src/store.js";
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const reply = (code, message) => res.status(code).json({ message });
  if (req.method !== "POST") return reply(405, "POST required.");
  const auth = req.headers.authorization;
  if (!auth?.startsWith("Bearer ")) return reply(401, "Sign in again.");
  if (!(await guard(req,res,'payments'))) return;
  try {
    if (!(await api("access?select=account", auth.slice(7))).length)
      return reply(403, "Owner access required.");
  } catch {
    return reply(401, "Check your Studio session.");
  }
  const { DARAJA_SANDBOX_KEY: key, DARAJA_SANDBOX_SECRET: secret } =
    process.env;
  if (!key || !secret)
    return reply(
      503,
      "Not configured. Set DARAJA_SANDBOX_KEY and DARAJA_SANDBOX_SECRET in Vercel, then redeploy.",
    );
  try {
    const headers = {
      Authorization:
        "Basic " + Buffer.from(key + ":" + secret).toString("base64"),
    };
    const response = await fetch(
      "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials",
      { headers, redirect: "error", signal: AbortSignal.timeout(8500) },
    );
    if (!response.ok) throw Error();
    const { access_token: access } = await response.json();
    if (!access) throw Error();
    if (req.body?.simulate !== true)
      return reply(
        200,
        "Sandbox authentication succeeded. Live payments are off.",
      );
    const {
      DARAJA_SANDBOX_SHORTCODE: code,
      DARAJA_SANDBOX_PASSKEY: pass,
      DARAJA_SANDBOX_CALLBACK: callback,
      DARAJA_SANDBOX_PHONE: phone,
    } = process.env;
    if (
      !/^\d{5,6}$/.test(code) ||
      !pass ||
      !/^2547\d{8}$/.test(phone) ||
      !callback ||
      new URL(callback).protocol !== "https:"
    )
      return reply(
        503,
        "Configure the sandbox shortcode, passkey, HTTPS callback and simulator phone in Vercel.",
      );
    const stamp = new Date(Date.now() + 10800000)
      .toISOString()
      .slice(0, 19)
      .replace(/\D/g, "");
    const payload = {
      BusinessShortCode: code,
      Timestamp: stamp,
      Password: Buffer.from(code + pass + stamp).toString("base64"),
      TransactionType: "CustomerPayBillOnline",
      Amount: 1,
      PartyA: phone,
      PhoneNumber: phone,
      PartyB: code,
      CallBackURL: callback,
      AccountReference: "StudioTest",
      TransactionDesc: "Sandbox test",
    };
    if (!(await reserve("sandbox-"+Math.floor(Date.now()/60000),100,true))) return reply(409,"Simulation pending.");
    const test = await fetch(
      "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest",
      {
        method: "POST",
        headers: {
          Authorization: "Bearer " + access,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(10000),
        redirect: "error",
      },
    );
    if (test.ok && String((await test.json()).ResponseCode) === "0")
      return reply(
        200,
        "Sandbox request accepted. No money moved. Check your test callback for the simulated result.",
      );
  } catch {}
  return reply(
    502,
    "Sandbox connection failed. Check the test credentials and retry.",
  );
}

