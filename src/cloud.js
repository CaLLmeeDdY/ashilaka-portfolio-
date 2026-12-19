import { host, apikey } from "./store";
const base = host + "/storage/v1/object",
  bucket = "studio-photos";
const prefix = "/api/media?photo=";
const entries = new Map();
const bySite = (slug) => {
  if (!entries.has(slug)) entries.set(slug, new Map());
  return entries.get(slug);
};
const headers = (token) => ({ apikey, Authorization: "Bearer " + token });
const failure = () =>
  Error(
    "Cloud photo unavailable. Check your site access and connection, then retry.",
  );
const valid = (name) => /^[a-f0-9-]{36}\.webp$/.test(name);
export async function upload(slug, token, data) {
  if (!data.startsWith("data:image/webp;base64,"))
    throw Error("Choose a WebP, JPEG or PNG image.");
  const bank = bySite(slug);
  if (bank.has(data)) return bank.get(data);
  const path = slug + "/" + crypto.randomUUID() + ".webp";
  const bytes = Uint8Array.from(atob(data.split(",")[1]), (c) =>
    c.charCodeAt(0),
  );
  if (bytes.length > 1572864)
    throw Error("Use a smaller photo (maximum 1.5 MB after compression).");
  const res = await fetch(base + "/" + bucket + "/" + path, {
    method: "POST",
    headers: { ...headers(token), "Content-Type": "image/webp" },
    body: bytes,
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw failure();
  bank.set(data, prefix + path);
  return prefix + path;
}
export async function download(slug, token, name) {
  if (!valid(name)) throw failure();
  const path = slug + "/" + name;
  const res = await fetch(base + "/authenticated/" + bucket + "/" + path, {
    headers: headers(token),
    cache: "no-store",
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw failure();
  const blob = await res.blob();
  if (blob.type !== "image/webp") throw failure();
  const data = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(failure());
    reader.readAsDataURL(blob);
  });
  bySite(slug).set(data, prefix + path);
  return data;
}
export async function gallery(slug, token, offset = 0) {
  const r = await fetch(base + "/list/" + bucket, {
    method: "POST",
    headers: { ...headers(token), "Content-Type": "application/json" },
    body: JSON.stringify({
      prefix: slug + "/",
      limit: 24,
      offset,
      sortBy: { column: "created_at", order: "desc" },
    }),
  });
  if (!r.ok) throw failure();
  const rows = await r.json();
  return rows.filter((row) => valid(row.name));
}
export async function remove(slug, token, name) {
  if (!valid(name)) throw failure();
  const res = await fetch(base + "/" + bucket, {
    method: "DELETE",
    headers: { ...headers(token), "Content-Type": "application/json" },
    body: JSON.stringify({ prefixes: [slug + "/" + name] }),
  });
  if (!res.ok || !(await res.json()).length)
    throw Error(
      "Photo retained. Check saved drafts, published pages, history and your access.",
    );
  for (const [data, url] of bySite(slug))
    if (url === prefix + slug + "/" + name) bySite(slug).delete(data);
}
function transform(site, fn) {
  return JSON.parse(
    JSON.stringify(site, (k, v) => (typeof v === "string" ? fn(v) : v)),
  );
}
export function compact(site, slug) {
  return transform(site, (v) => bySite(slug).get(v) || v);
}
export async function storePhotos(site, slug, token) {
  const pending = new Set();
  transform(site, (v) => {
    if (v.startsWith("data:image/webp;base64,")) pending.add(v);
    return v;
  });
  for (const data of pending) await upload(slug, token, data);
  return compact(site, slug);
}
export async function expand(site, slug, token) {
  if (!site) return site;
  const table = new Map();
  const start = prefix + slug + "/";
  transform(site, (v) => {
    if (v.startsWith(start) && valid(v.slice(start.length))) table.set(v, null);
    return v;
  });
  const queue = [...table.keys()];
  async function worker() {
    while (queue.length) {
      const url = queue.pop();
      table.set(url, await download(slug, token, url.slice(start.length)));
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  return transform(site, (v) => table.get(v) || v);
}
