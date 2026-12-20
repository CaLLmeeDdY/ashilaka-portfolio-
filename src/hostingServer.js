import { api } from "./store.js";
import { validHost } from "./hostnames.js";
export async function search(domain) {
  if (!validHost(domain)) throw Error();
  const r = await fetch("https://api.vercel.com/v1/registrar/domains/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ domains: [domain] }),
    signal: AbortSignal.timeout(9000),
  });
  const x = (await r.json()).results?.[0];
  if (!r.ok || x?.domain !== domain || typeof x.available !== "boolean")
    throw Error();
  return {
    available: x.available,
    price: x.price,
    renewal: x.renewalPrice,
    years: x.years,
  };
}
function zoneFor(domain) {
  try {
    const zones = JSON.parse(process.env.NETASH_DNS_ZONES || "{}");
    const zone = Object.keys(zones)
      .filter((z) => validHost(z) && (domain === z || domain.endsWith("." + z)))
      .sort((a, b) => b.length - a.length)[0];
    const id = zones[zone];
    if (zone && /^[a-f0-9]{32}$/.test(id) && process.env.NETASH_DNS_TOKEN)
      return { zone, id };
  } catch {}
}
function target(domain, data, zone) {
  const top = (rows) =>
    [...(rows || [])].sort((a, b) => a.rank - b.rank)[0]?.value;
  const ip = top(data.recommendedIPv4)?.[0],
    cname = top(data.recommendedCNAME)?.replace(/\.$/, "");
  const apex = zone
    ? domain === zone
    : domain.split(".").length === 2 ||
      /^[^.]+\.(co|or|ac|ne|go|sc)\.ke$/.test(domain);
  if (!apex && cname && /^[\w.-]+$/.test(cname))
    return { type: "CNAME", value: cname };
  if (ip && /^(\d{1,3}\.){3}\d{1,3}$/.test(ip)) return { type: "A", value: ip };
  return null;
}
async function addDns(call, zone, domain, record) {
  const path =
    "https://api.cloudflare.com/client/v4/zones/" + zone.id + "/dns_records";
  const token = process.env.NETASH_DNS_TOKEN;
  const listed = await call(
    path + "?name=" + encodeURIComponent(domain) + "&per_page=100",
    token,
  );
  const data = listed.data;
  if (
    !listed.ok ||
    !data.success ||
    !Array.isArray(data.result) ||
    data.result_info?.total_pages > 1
  )
    throw Error();
  const old = data.result.filter((r) => r.name === domain);
  if (old.some((x) => x.type === record.type && x.content === record.value))
    return "DNS record already exists.";
  if (
    old.some(
      (x) =>
        record.type === "CNAME" ||
        ["A", "AAAA", "CNAME", "NS"].includes(x.type),
    )
  )
    return "Existing DNS records need owner review. Nothing overwritten.";
  const result = await call(path, token, {
    name: domain,
    type: record.type,
    content: record.value,
    ttl: 1,
    proxied: false,
  });
  if (!result.ok || !result.data.success) throw Error();
  return "DNS record added. Waiting for propagation.";
}
export async function connect({
  call,
  domain,
  slug,
  token,
  key,
  team,
  project,
  action,
  expected,
  automatic,
}) {
  const routes = automatic
    ? []
    : await api("domains?select=slug&domain=eq." + domain, token);
  if (routes.some((r) => r.slug !== slug))
    return { error: "This hostname is mapped to another project." };
  const path = "/projects/" + encodeURIComponent(project) + "/domains",
    suffix = team ? "?teamId=" + encodeURIComponent(team) : "";
  const root = "https://api.vercel.com";
  const get = () => call(root + "/v9" + path + "/" + domain + suffix, key);
  let r = await get();
  if (r.status === 404 && action === "connect")
    r = await call(root + "/v10" + path + suffix, key, { name: domain });
  if (!r.ok || r.data.name !== domain || r.data.redirect)
    return {
      error:
        "Check the production project, redirects and domain settings in Vercel.",
    };
  if (!r.data.verified && (action === "finish" || automatic)) {
    const v = await call(
      root + "/v9" + path + "/" + domain + "/verify" + suffix,
      key,
      {},
    );
    if (v.ok && v.data.name === domain) r = v;
  }
  const verified = r.data.verified === true;
  const challenge = (r.data.verification || [])
    .filter((x) => x.type === "TXT")
    .map((x) => ({ type: "TXT", name: x.domain, value: x.value }));
  const cfg = await call(
    root +
      "/v6/domains/" +
      domain +
      "/config?projectIdOrName=" +
      encodeURIComponent(project) +
      (team ? "&teamId=" + encodeURIComponent(team) : ""),
    key,
  );
  const zone = zoneFor(domain),
    record = cfg.ok ? target(domain, cfg.data, zone?.zone) : null;
  const ready = cfg.ok && cfg.data.misconfigured === false;
  const info = {
    verified,
    ready,
    domain,
    record,
    challenge,
    canAdd: !!zone && !!record && verified && !ready,
    mapped: routes.length > 0,
  };
  if (automatic && info.canAdd)
    return { ...info, message: await addDns(call, zone, domain, record) };
  if (action === "dns") {
    if (
      !info.canAdd ||
      record.type !== expected?.type ||
      record.value !== expected?.value
    )
      return {
        error: "DNS settings changed. Check again before adding a record.",
      };
    return { ...info, message: await addDns(call, zone, domain, record) };
  }
  if (verified && ready && !info.mapped) {
    if (automatic) await automatic();
    else await api("domains", token, { slug, domain });
    info.mapped = true;
  }
  return {
    ...info,
    message: !verified
      ? "Complete the Vercel ownership check."
      : !ready
        ? "Waiting for website DNS."
        : "Studio routing is connected. Open the secure address to check HTTPS.",
  };
}
