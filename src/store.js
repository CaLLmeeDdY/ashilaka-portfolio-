import {bounded} from './bounded.js';
const config = import.meta.env ?? process.env;
const target = config.VITE_NETASH_STAGE_URL || "";
if (target && (!/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(target) ||
  ['qdkeqkzwsegqyoogeenp','gjfitxqclpsvjqplukbh'].includes(target.slice(8,28))))
  throw Error('Use a separate staging project.');
export const host = target || "https://staging.invalid";
export const apikey = config.VITE_NETASH_STAGE_PUBLIC || "";
if (apikey && !apikey.startsWith('sb_publishable_')) throw Error('Publishable keys only.');
export const safe = (s) => (/^https:\/\/[^/\s]/i.test(s || "") ? s : "");
export const photo = (s) =>
  safe(s) ||
  (/^data:image\/(webp|png|jpeg);base64,|^\/[a-zA-Z0-9_-]/.test(s || "")
    ? s
    : "");
export async function api(path, token, body, method = body ? "POST" : "GET") {
  const r = await bounded(
    typeof window !== "undefined" && path==="/auth/v1/token?grant_type=password"
      ? "/api/session" : host + (path.startsWith("/") ? path : "/rest/v1/studio_" + path),
    {
      method,
      signal: AbortSignal.timeout(16000),
      cache: "no-store",
      redirect: "error",
      referrerPolicy: "no-referrer",
      headers: {
        apikey,
        ...(token ? { Authorization: "Bearer " + token } : {}),
        "Content-Type": "application/json",
        Prefer: path.includes("on_conflict")
          ? "return=representation,resolution=merge-duplicates"
          : "return=representation",
      },
      body: body ? JSON.stringify(body) : undefined,
    },
  );
  if (!r.ok && path === "/auth/v1/token?grant_type=password" && [400,401,422].includes(r.status)) {
    const data = await r.json().catch(()=>null);
    if (data?.error_code === "email_not_confirmed") throw Error("Confirm your email before signing in.");
    throw Error("Incorrect email or password. Try again or use Forgot password.");
  }
  if (!r.ok)
    throw Error(
      r.status === 401
        ? "Session expired or invalid login. Sign in again."
        : r.status === 403
          ? "You do not have access to this site."
          : r.status === 429
            ? "Please wait before trying again."
            : "Request failed (" +
              r.status +
              "). Check your connection and account.",
    );
  const raw = await r.text();
  return raw ? JSON.parse(raw) : null;
}
export { pathFor } from "./siteAddress.js";
export function client(kind) {
  const [first, role, intro, service, accent] = {
    Portfolio: [
      "Your name",
      "Portfolio",
      "Introduce yourself and your work.",
      "Selected work",
      "#86def1",
    ],
    Marketplace: [
      "Your shop",
      "Marketplace",
      "Discover products from our sellers.",
      "How to order",
      "#ffbe8b",
    ],
    Restaurant: [
      "Your restaurant",
      "Dining",
      "Share your menu and where to find you.",
      "Reservations",
      "#ffd584",
    ],
    Hotel: [
      "Your hotel",
      "Stay with us",
      "Introduce your location and what makes your rooms special.",
      "Rooms & rates",
      "#f5c88b",
    ],
    Marketing: [
      "Your agency",
      "Creative studio",
      "Show the audience you help and the results you deliver.",
      "Campaign strategy",
      "#e7bbff",
    ],
    Business: [
      "Your business",
      "Local services",
      "Describe your offer and how customers can book.",
      "Our services",
      "#67edcb",
    ],
  }[kind];
  return {
    kind,
    first,
    role,
    intro,
    accent,
    location: "Kenya",
    services: [[service, "Add details, availability and pricing."]],
    email: "",
    chat: "",
    portrait: "",
    extra: [],
    social: [],
    about: "",
    hello: "Get in touch",
    background: "#0b151d",
    font: "System",
    seo: "",
    description: "",
  };
}

