import { useEffect, useState } from "react";
import { pathFor, subdomain } from "./siteAddress.js";

export function useLiveAddress(slug, live, revision) {
  const short = "https://netash.co.ke" + pathFor(slug);
  const candidate = subdomain(slug);
  const [verified, set] = useState("");
  useEffect(() => {
    set("");
    if (!candidate || !live) return;
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), 5500);
    fetch(candidate + "/netash-host.txt", {
      credentials: "omit", redirect: "error", referrerPolicy:"no-referrer",
      cache:"no-store", signal:abort.signal,
    }).then(r => r.ok ? r.text() : "").then(text => {
      if (!abort.signal.aborted && text.trim() === "netash-studio-tenant-v1") set(candidate);
    }).catch(() => {}).finally(() => clearTimeout(timer));
    return () => { clearTimeout(timer); abort.abort(); };
  }, [candidate, live, revision]);
  const ready = !!live && !!candidate && verified === candidate;
  return { url: ready ? candidate : short, ready, candidate, short };
}

export default function LiveAddress({slug,live, children}) {
  const {url} = useLiveAddress(slug,live);
  return live ? <a target="_blank" rel="noreferrer" href={url}>{children || url.slice(8)}</a> : <span>{url.slice(8)}</span>;
}
