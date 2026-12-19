// Anonymous reads only. Storage RLS checks the exact reference against the live page.
import { host, apikey } from "../src/store.js";
export default async function handler(req, res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "private, no-store");
  const path = req.query.photo;
  if (
    req.method !== "GET" ||
    typeof path !== "string" ||
    !/^[a-z0-9][a-z0-9-]{1,48}\/[a-f0-9-]{36}\.webp$/.test(path)
  )
    return res.status(404).end();
  try {
    const r = await fetch(
      host + "/storage/v1/object/authenticated/studio-photos/" + path,
      {
        headers: { apikey },
        redirect: "error",
        signal: AbortSignal.timeout(10000),
      },
    );
    if (!r.ok || r.headers.get("content-type")?.split(";")[0] !== "image/webp")
      return res.status(404).end();
    const bytes = Buffer.from(await r.arrayBuffer());
    if (
      bytes.toString("ascii", 0, 4) !== "RIFF" ||
      bytes.toString("ascii", 8, 12) !== "WEBP"
    )
      return res.status(404).end();
    res.setHeader("Content-Type", "image/webp");
    return res.status(200).send(bytes);
  } catch {
    return res.status(503).end();
  }
}
