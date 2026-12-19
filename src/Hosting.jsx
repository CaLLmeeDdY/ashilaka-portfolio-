import Launch from "./Launch";
import React, { useState, useEffect } from "react";
import { api } from "./store";
export default function Hosting({ slug, token, d, manager, edit, saved }) {
  const [list, set] = useState([]),
    [message, say] = useState(""),
    [busy, lock] = useState(false);
  const domain = typeof d.domainRequest === "string" ? d.domainRequest : "";
  const valid =
    domain.length <= 253 &&
    /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain) &&
    !/(^|\.)(netash\.co\.ke|vercel\.app)$/.test(domain);
  async function run(action) {
    lock(true);
    say("");
    try {
      if (action) await action();
      set(await api("domains?select=domain&slug=eq." + slug, token));
      if (action)
        say("Studio routing updated. Check Vercel and DNS separately.");
    } catch (e) {
      say(e.message + " Check whether the domain is already assigned.");
    } finally {
      lock(false);
    }
  }
  useEffect(() => {
    if (manager) run();
  }, [slug, manager]);
  return (
    <>
      <Launch
        key={slug}
        {...{ token, slug, saved, manager, valid, domain }}
        refresh={() => run()}
      />
      <h3>Optional custom address</h3>
      <label>
        Preferred domain
        <input
          placeholder="example.co.ke"
          value={domain}
          onChange={(e) =>
            edit("domainRequest", e.target.value.trim().toLowerCase())
          }
        />
      </label>
      <p>
        {domain && !valid
          ? "Enter a separate domain without https:// or a path."
          : "Saved with the private draft. Availability and ownership must be checked separately."}
      </p>
      {!manager && (
        <p>
          Choose Submit for review to share your choice with Edwin. Only Edwin
          can publish and connect a domain.
        </p>
      )}
      <div className="tip">
        <b>Compare registration and renewal</b>
        <p>
          <a href="https://truehost.co.ke/" target="_blank" rel="noreferrer">
            Truehost Kenya ↗
          </a>{" "}
          · .co.ke KSh 999 first year, KSh 1,500 renewal. .ke KSh 2,999 then KSh
          3,000.
        </p>
        <p>
          <a href="https://www.hostafrica.ke/" target="_blank" rel="noreferrer">
            HOSTAFRICA ↗
          </a>{" "}
          · .co.ke KSh 199 first year, KSh 2,350 renewal.
        </p>
        <small>
          Indicative prices. Check current taxes and renewal fees before paying.
          Hosting is separate.
        </small>
      </div>
      {manager && (
        <>
          <h3>Connect to this project</h3>
          <ol>
            <li>
              Confirm ownership and client approval. Publish and check the
              included address first.
            </li>
            <li>
              Open the production project in{" "}
              <a
                href="https://vercel.com/dashboard"
                target="_blank"
                rel="noreferrer"
              >
                Vercel ↗
              </a>
              . Under Settings → Domains, add the exact hostname. Use a
              commercial plan for client work.
            </li>
            <li>
              Enter the DNS records Vercel shows at your DNS provider. Keep
              existing email records. Wait for verification and HTTPS.
            </li>
            <li>
              Map that hostname below. Test in a private window. Repeat for www
              or redirect it in Vercel.
            </li>
          </ol>
          <button
            disabled={!saved || !valid || busy}
            onClick={() => {
              if (
                confirm(
                  "Route " +
                    domain +
                    " to " +
                    slug +
                    "? Confirm ownership and Vercel setup first.",
                )
              )
                run(() => api("domains", token, { slug, domain }));
            }}
          >
            Map domain
          </button>
          <p>
            Mapping only changes Studio routing. It does not buy a domain or
            change DNS.
          </p>
          {list.map((x) => (
            <p key={x.domain}>
              {x.domain}{" "}
              <button
                disabled={busy}
                onClick={() => {
                  if (confirm("Disconnect " + x.domain + " from Studio?"))
                    run(() =>
                      api(
                        "domains?slug=eq." +
                          slug +
                          "&domain=eq." +
                          encodeURIComponent(x.domain),
                        token,
                        null,
                        "DELETE",
                      ),
                    );
                }}
              >
                Disconnect
              </button>
            </p>
          ))}
          <small role="status">{busy ? "Checking…" : message}</small>
        </>
      )}
    </>
  );
}
