import { lookup } from "node:dns/promises";
import { get } from "node:https";
import { isIPv4 } from "node:net";
import { api } from "../src/store.js";

const limit = 1500000;
export function publicAddress(address) {
  if (!isIPv4(address)) return false;
  const [a, b, c] = address.split(".").map(Number);
  return !(
    [0, 10, 127].includes(a) ||
    a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && (b === 168 || b === 0 || (b === 88 && c === 99))) ||
    (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
    (a === 203 && b === 0 && c === 113)
  );
}
function check(u) {
  if (
    u.protocol !== "https:" ||
    u.port ||
    u.username ||
    u.password ||
    u.href.length > 2048 ||
    !/^([a-z0-9-]+\.)+[a-z]{2,63}$/.test(u.hostname) ||
    /\.(local|internal|localhost|home|lan|test|invalid|onion)$/.test(u.hostname)
  )
    throw Error(
      "Use a public HTTPS website without credentials or a custom port.",
    );
  u.hash = "";
  return u;
}
export function source(input) {
  const u = check(new URL(input));
  if (
    !["github.com", "www.github.com", "raw.githubusercontent.com"].includes(
      u.hostname,
    )
  )
    return { url: u, git: false };
  const raw = u.hostname === "raw.githubusercontent.com";
  const [owner, repo, mode, branch, ...rest] = u.pathname
    .slice(1)
    .replace(/\/$/, "")
    .split("/");
  if (
    !/^[\w.-]+$/.test(owner || "") ||
    !/^[\w.-]+$/.test(repo || "") ||
    (!raw && mode && !["blob", "tree"].includes(mode))
  )
    throw Error("Paste the public repository or an HTML file link.");
  const ref = raw ? mode : branch || "HEAD";
  const path = raw ? [branch, ...rest] : rest;
  if (!raw && mode !== "blob") path.push("index.html");
  if (
    !/^[\w.-]+$/.test(ref || "") ||
    !path.every((x) => x && /^[\w.%-]+$/.test(x) && !/%(2f|5c)/i.test(x)) ||
    !/[.]html?$/i.test(path.at(-1))
  )
    throw Error("Choose an HTML file or repository with index.html.");
  return {
    git: true,
    url: new URL(
      "https://raw.githubusercontent.com/" +
        owner +
        "/" +
        repo.replace(/[.]git$/, "") +
        "/" +
        ref +
        "/" +
        path.join("/"),
    ),
  };
}
async function download(url, git, signal, redirects = 0) {
  check(url);
  if (redirects > 3 || (git && url.hostname !== "raw.githubusercontent.com"))
    throw Error("Use the final public HTML address.");
  const ips = await lookup(url.hostname, { family: 4, all: true }).catch(
    (e) => {
      if (["ENOTFOUND", "ENODATA"].includes(e.code))
        throw Error(
          "No public IPv4 address was found for " +
            url.hostname +
            ". Check the spelling or copy the full address from your browser.",
        );
      throw e;
    },
  );
  if (!ips.length || ips.some((i) => !publicAddress(i.address)))
    throw Error("This address is unavailable.");
  // Pin the validated IPv4 endpoint and keep the original hostname for TLS.
  const response = await new Promise((resolve, reject) => {
    get(
      url,
      {
        signal,
        family: 4,
        agent: false,
        lookup: (_, opts, cb) =>
          opts.all ? cb(null, [ips[0]]) : cb(null, ips[0].address, 4),
        headers: {
          Accept: git ? "text/plain" : "text/html,application/xhtml+xml",
          "Accept-Encoding": "identity",
          "User-Agent": "NETASH-Studio-Import/1.0",
        },
      },
      resolve,
    ).on("error", reject);
  });
  const fail = (msg) => {
    response.destroy();
    throw Error(msg);
  };
  if (
    [301, 302, 303, 307, 308].includes(response.statusCode) &&
    response.headers.location
  ) {
    response.destroy();
    return download(
      new URL(response.headers.location, url),
      git,
      signal,
      redirects + 1,
    );
  }
  if (response.statusCode !== 200)
    fail(
      git
        ? "Cannot read this file. Check the public branch and index.html path."
        : "That page is unavailable or blocks imports. Try a saved HTML file.",
    );
  if (
    !/^(text\/html|application\/xhtml\+xml)(;|$)/i.test(
      response.headers["content-type"] || "",
    ) &&
    !(git && /^text\/plain/i.test(response.headers["content-type"] || ""))
  )
    fail("Choose an HTML page.");
  const chunks = [];
  let size = 0;
  for await (const chunk of response) {
    size += chunk.length;
    if (size > limit) fail("This page exceeds 1.5 MB.");
    chunks.push(chunk);
  }
  return { html: Buffer.concat(chunks).toString("utf8"), base: url.href, git };
}
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private,no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const fail = (message, status = 400) => res.status(status).json({ message });
  if (req.method !== "POST") return fail("POST required", 405);
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return fail("Sign in to Studio.", 401);
  try {
    if (
      !(await api("drafts?select=slug&limit=1", token)).length &&
      !(await api("access?select=account", token)).length
    )
      return fail("Editor access required.", 403);
  } catch {
    return fail("Sign in again.", 401);
  }
  try {
    const { url, git } = source(req.body?.url);
    const body = await download(url, git, AbortSignal.timeout(11000));
    res.status(200).json(body);
  } catch (e) {
    if (e.name === "AbortError")
      return fail(
        "The source did not respond in time. Retry or paste the visible page content.",
      );
    if (
      [
        "CERT_HAS_EXPIRED",
        "ERR_TLS_CERT_ALTNAME_INVALID",
        "UNABLE_TO_VERIFY_LEAF_SIGNATURE",
      ].includes(e.code)
    )
      return fail(
        "The source has a certificate problem. Verify the HTTPS address.",
      );
    return fail(
      e.code || e.name !== "Error"
        ? "Could not open this public HTTPS page. Check the URL or try an HTML file."
        : e.message,
    );
  }
}
