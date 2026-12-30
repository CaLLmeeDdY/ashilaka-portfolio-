import { FiExternalLink } from "react-icons/fi";
import React, { useEffect, useState, useRef } from "react";
import { api } from "./store";
import { useLiveAddress } from "./LiveAddress";
import { hostname, validHost } from "./hostnames";
import Launch, { launch } from "./Launch";
import "./hosting.css";
import { reminders, renewalCalendar } from "./renewals";

function RenewalPlan({domain}) {
  const [expiry, setExpiry] = useState("");
  const dates = reminders(domain, expiry);
  return <details>
    <summary>Renewal reminders · {domain}</summary>
    <label>Expiry shown by your registrar
      <input type="date" value={expiry} onChange={e=>setExpiry(e.target.value)} />
    </label>
    {dates.length ? <>
      <p>Review on {dates.map(r=>r.date).join(", ")}. Import this file into your calendar and enable alerts. Replace the events after renewal.</p>
      <a download={domain+"-renewal.ics"} href={"data:text/calendar;charset=utf-8,"+encodeURIComponent(renewalCalendar(domain,expiry))}>Download calendar reminders</a>
    </> : expiry ? <p>No future reminders. Check renewal status with the registrar now.</p> : <p>Get calendar reminders 30, 14, 7 and 1 day before expiry. Only upcoming dates are included.</p>}
    <p>The date stays in this form. No automatic charges or registrar orders.</p>
  </details>;
}

const resellerRequest = "Hello HostPinnacle, I operate NETASH Studio in Kenya. Can my account use a domain reseller API directly from a Node.js app on Vercel without buying web hosting? If you require WHMCS, which registrar module and licence do I need? Please share documentation and sandbox access instructions for .co.ke, .ke and .com availability, registration, renewals, expiry lookup, nameservers and order status. Please confirm registrant requirements, duplicate order protection, IP restrictions, deposit or wallet requirements, VAT-inclusive prices and renewal fees. Please do not send credentials in your reply.";

function Copy({ text }) {
  const [msg, set] = useState("Copy");
  return (
    <button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          set("Copied");
        } catch {
          set("Select the text above to copy");
        }
      }}
    >
      {msg}
    </button>
  );
}
function DNS({ domain, token, slug, configured, live, refresh, mapped }) {
  const [result, set] = useState(null),
    [message, say] = useState(""),
    [busy, lock] = useState(false),
    [watch, poll] = useState(false);
  async function check(action) {
    if (busy) return;
    lock(true);
    try {
      const answer = await launch(token, slug, action, {
        domain,
        expected: result?.record,
      });
      set(answer);
      say(answer.message);
      poll(!(answer.mapped && answer.ready && answer.verified));
      if (answer.mapped) await refresh();
    } catch (e) {
      say(e.message);
      poll(false);
    } finally {
      lock(false);
    }
  }
  useEffect(() => {
    if (!watch || busy || !live || !configured) return;
    const timer = setInterval(() => {
      if (!document.hidden) check("finish");
    }, 30000);
    return () => clearInterval(timer);
  }, [watch, busy, live, configured]);
  const record = result?.record;
  const records = [
    ...(result?.challenge || []),
    ...(record && !result.ready ? [{ ...record, name: domain }] : []),
  ];
  return (
    <>
      {configured ? (
        <>
          <p>
            Confirm the client owns {domain} and has approved routing it to this
            project. Connection adds it to Vercel and maps it after verification
            and DNS checks.
          </p>
          <button
            disabled={busy || !live}
            className="go"
            onClick={() => {
              if (
                confirm(
                  "Connect " +
                    domain +
                    " to " +
                    slug +
                    "? I confirm ownership and authorise automatic mapping after verification.",
                )
              )
                check("connect");
            }}
          >
            {mapped ? "Check connection" : "Connect through Vercel"}
          </button>
          {result && (
            <>
              <p>
                Ownership · {result.verified ? "Verified" : "Pending"}
                <br />
                DNS · {result.ready ? "Ready" : "Pending"}
                <br />
                Studio · {result.mapped ? "Mapped" : "Waiting"}
              </p>
              {records.map((x, i) => (
                <div key={i} className="dns-row">
                  <b>{x.type}</b> · {x.name}
                  <code>{x.value}</code>
                  <Copy text={x.value} />
                </div>
              ))}
              {records.length > 0 && (
                <p>
                  Instructions for the DNS owner
                  <br />
                  <Copy
                    text={[
                      "Website DNS for " + domain,
                      ...records.map((x) =>
                        [x.type, x.name, x.value].join("  "),
                      ),
                      "Please preserve email records and confirm once updated.",
                    ].join("\n")}
                  />
                </p>
              )}
              {result.canAdd && (
                <button
                  disabled={busy}
                  onClick={() => {
                    if (
                      confirm(
                        "Add a new " +
                          record.type +
                          " record for " +
                          domain +
                          " pointing to " +
                          record.value +
                          " in Cloudflare? Existing records will not be replaced.",
                      )
                    )
                      check("dns");
                  }}
                >
                  Add missing DNS record
                </button>
              )}
              {watch ? (
                <>
                  <p>
                    Checking every 30 seconds while this panel is open. After
                    leaving, use Connect again to resume.
                  </p>
                  <button onClick={() => poll(false)}>Stop checks</button>
                </>
              ) : null}
              <button disabled={busy} onClick={() => check("finish")}>
                Verify now
              </button>
            </>
          )}
        </>
      ) : (
        <p>
          Automatic connection is not configured. Use the manual steps below
          after publication.
        </p>
      )}
      <p role="status">{busy ? "Checking Vercel…" : message}</p>
      <details open={!configured}>
        <summary>Manual setup and troubleshooting</summary>
        <ol>
          <li>
            Verify domain ownership and publication. In the production{" "}
            <a
              href="https://vercel.com/dashboard"
              target="_blank"
              rel="noreferrer"
            >
              Vercel project ↗
            </a>
            , choose Settings → Domains and add <b>{domain}</b>.
          </li>
          <li>
            At the authoritative DNS provider, save a copy of current records.
            If prompted, add Vercel’s exact TXT verification name and value.
            Some providers add the domain suffix automatically.
          </li>
          <li>
            Enter the website A or CNAME target shown for this hostname in
            Vercel. Use @ for the root or www for that subdomain when the
            provider expects a relative name. Review conflicting records with
            the owner. Keep email MX, SPF, DKIM and other unrelated records.
          </li>
          <li>
            Wait for Vercel to show valid configuration and HTTPS. Retry
            automatic verification or confirm manual mapping below. If pending,
            check the authoritative nameservers, spelling and conflicting
            records.
          </li>
          <li>
            Open the secure URL and check the homepage and a second page. Add
            www separately or set a redirect in Vercel. A hostname is not
            automatically a www alias.
          </li>
        </ol>
        {!mapped && !configured && (
          <button
            disabled={!live || busy}
            onClick={async () => {
              if (
                !confirm(
                  "I verified ownership, DNS, HTTPS, publication and client approval. Map " +
                    domain +
                    " to " +
                    slug +
                    "?",
                )
              )
                return;
              lock(true);
              try {
                await api("domains", token, { slug, domain });
                await refresh();
                say("Mapped. Check the secure website.");
              } catch {
                say("Unable to map. Check for another assignment.");
              } finally {
                lock(false);
              }
            }}
          >
            Confirm manual mapping
          </button>
        )}
      </details>
    </>
  );
}
export default function Hosting({
  slug,
  token,
  d,
  manager,
  edit,
  saved,
  dirty,
  commit,
  review,
  publisher,
  approved,
  publication,
  billing,
  openBilling,
}) {
  const domain = typeof d.domainRequest === "string" ? d.domainRequest : "";
  const [custom, choose] = useState(false);
  const valid = validHost(domain);
  const [list, routes] = useState([]),
    [info, set] = useState(null),
    [msg, say] = useState(""),
    [lookup, result] = useState(""),
    [searching, wait] = useState(false);
  const {url,ready,candidate,short} = useLiveAddress(slug, info?.live, info);
  const [setup, setSetup] = useState("");
  const [attaching, setAttaching] = useState(false);
  async function enableSubdomains() {
    if (attaching || !manager || !info?.configured ||
        !confirm("Attach *.netash.co.ke to this Vercel production project for all published clients? This changes project routing. No domain purchase or DNS record edit is included.")) return;
    setAttaching(true);
    try {
      const answer = await launch(token,slug,"wildcard",{confirm:"*.netash.co.ke"});
      setSetup(answer.message);
      await refresh();
    } catch (error) { setSetup(error.message); }
    finally { setAttaching(false); }
  }
  const sequence = useRef(0);
  const [checking, checkingNow] = useState(false);
  const [routeError, routeMessage] = useState("");

  const preferred = valid && saved && !dirty ? domain : "";
  async function mappings() {
    if (manager)
      routes(await api("domains?select=domain&slug=eq." + slug, token));
  }
  async function refresh() {
    const request = ++sequence.current;
    checkingNow(true);
    try {
      const response = await launch(token, slug, "status", {
        domain: preferred,
      });
      if (request !== sequence.current) return;
      set({ ...response, checked: preferred });
      say("");
      try {
        await mappings();
        if (request === sequence.current) routeMessage("");
      } catch {
        if (request === sequence.current)
          routeMessage(
            "Could not load connected domains. Refresh status to retry.",
          );
      }
    } catch {
      if (request !== sequence.current) return;
      say("Hosting status unavailable. Refresh before making changes.");
      set(null);
    } finally {
      if (request === sequence.current) checkingNow(false);
    }
  }
  useEffect(() => {
    if (saved) refresh();
  }, [saved, preferred, publication]);
  const mapped =
    valid &&
    (manager
      ? list.some((x) => x.domain === domain)
      : info?.checked === domain && info?.mapped);
  async function search() {
    wait(true);
    try {
      const x = await launch(token, slug, "search", { domain });
      result(
        x.available
          ? "Vercel lists " +
              domain +
              " as available." +
              (Number.isFinite(x.price)
                ? " Registration US$" +
                  x.price +
                  " for " +
                  x.years +
                  " year(s)."
                : "") +
              (Number.isFinite(x.renewal)
                ? " Renewal US$" + x.renewal + "."
                : "") +
              " Confirm the final registrar price."
          : "Vercel does not offer this name. It may be taken or the extension may be unsupported. Check HostPinnacle directly for Kenyan names.",
      );
    } catch {
      result("Search unavailable. Use the registrar check below.");
    } finally {
      wait(false);
    }
  }
  if (billing)
    return (
      <div className="hosting-flow billing-panel">
        <div className="billing-header">
          <small>NETASH · {slug}</small>
          <h2>Hosting payments</h2>
          {!saved || dirty ? (
            <p>Save your draft to continue.</p>
          ) : !info ? (
            <p role="status">{msg || "Checking Paystack…"}</p>
          ) : (
            <>
              <strong className="pay-mode">
                {!info.payments
                  ? "Payment setup required"
                  : info.test
                    ? "Test mode"
                    : "Live mode"}
              </strong>
              <p>
                {!info.payments
                  ? manager
                    ? "Set PAYSTACK_SECRET_KEY privately in your Vercel project and redeploy. Start with a test key."
                    : "Ask Edwin to configure payments."
                  : info.test
                    ? "Use Paystack’s simulator to check payment verification."
                    : info.stk
                      ? "Confirm the invoice, then approve the exact amount on your phone."
                      : "Direct M-Pesa prompts are off. Use Paystack checkout if offered."}
              </p>
            </>
          )}
          {!saved || dirty ? (
            <button className="go" onClick={commit}>
              Save draft
            </button>
          ) : (
            <button disabled={checking} onClick={refresh}>
              {checking ? "Checking…" : "Refresh status"}
            </button>
          )}
        </div>
        {saved && !dirty && info && (
          <Launch
            {...{ slug, token, info, manager, refresh }}
            standalone
            domain={preferred}
          />
        )}
        {manager && (
          <details>
            <summary>Payment setup</summary>
            <p>
              For live M-Pesa, enable the channel with Paystack and set
              NETASH_MPESA_STK to enabled in Vercel. Redeploy after changing
              settings. Never put keys in a project.
            </p>
            <p>
              For a domain invoice, save the domain in Hosting first. For
              payments on your own website, open Site payments.
            </p>
          </details>
        )}
      </div>
    );
  return (
    <div className="hosting-flow">
      {manager && (
        <section className="owner-setup" aria-label="Owner setup">
          <div className="owner-line">
            <h2>Owner setup</h2>
            {saved && (
              <button disabled={checking} onClick={refresh}>
                {checking ? "Checking…" : "Refresh status"}
              </button>
            )}
          </div>
          {!saved ? (
            <p>Save this project to check your hosting and payment settings.</p>
          ) : !info ? (
            <p role="status">{msg || "Checking provider settings…"}</p>
          ) : (
            <dl>
              <div>
                <dt>Paystack</dt>
                <dd>
                  {!info.payments
                    ? "Missing"
                    : info.test
                      ? "Test mode"
                      : "Live mode"}
                </dd>
              </div>
              <div>
                <dt>M-Pesa prompts</dt>
                <dd>
                  {info.test ? "Simulation only" : info.stk ? "Enabled" : "Off"}
                </dd>
              </div>
              <div>
                <dt>Vercel domains</dt>
                <dd>{info.configured ? "Configured" : "Not configured"}</dd>
              </div>
            </dl>
          )}
          <details>
            <summary>Client subdomains · one-time setup</summary>
            <p>Example address · mranwifi.netash.co.ke</p>
            <p>DNS nameservers · {info?.nameservers?.join(", ") || "Check your registrar’s nameserver settings."}</p>
            <ol>
              <li>Connect the production Vercel project. Set NETASH_VERCEL_TOKEN and, if needed, NETASH_VERCEL_PROJECT and NETASH_VERCEL_TEAM in Vercel, then redeploy.</li>
              <li>Attach *.netash.co.ke here or in Vercel under Settings → Domains. Do not replace an existing wildcard used by another service.</li>
              <li>Check the wildcard in Vercel. With external DNS, use the exact wildcard target and certificate instructions Vercel provides. Preserve email records and check existing certificate services before delegating validation.</li>
              <li>Refresh status on a published client. Studio switches the share link once the subdomain serves this deployment over HTTPS.</li>
            </ol>
            <button disabled={!info?.configured || attaching} onClick={enableSubdomains}>{attaching?"Connecting…":"Attach *.netash.co.ke"}</button>
            <p role="status">{setup}</p>
            <a href="https://vercel.com/docs/domains/working-with-domains/add-a-domain" target="_blank" rel="noreferrer">Vercel DNS instructions ↗</a>
          </details>
          <details>
            <summary>Payment and domain automation</summary>
            <h3>1 · Confirm payment delivery</h3>
            <p>Open Paystack in Live mode, then Developers → API configuration. Compare the webhook URL below. If another service uses that field, keep it in place and arrange forwarding first.</p>
            <code>https://netash.co.ke/api/hosting-webhook</code>
            <Copy text="https://netash.co.ke/api/hosting-webhook" />
            <p>{info ? info.webhookMode === "timestamp" ? "Timestamped signature configured." : "Legacy signature check selected." : "Refresh to check the signature setting."} Verify delivery in Paystack using an existing hosting payment. A successful payment alone does not confirm webhook delivery.</p>
            <h3>2 · Confirm registrar access</h3>
            <p>HostPinnacle orders are manual. Copy this request into a <a href="https://www.hostpinnacle.co.ke/clients/submitticket.php" target="_blank" rel="noreferrer">HostPinnacle support ticket ↗</a> before buying a plan.</p>
            <code>{resellerRequest}</code><Copy text={resellerRequest} />
            <h3>3 · Register or renew</h3>
            <p>Check the name, registrant, full price and term before invoicing. For renewals, check the expiry and any existing auto-renewal first. Each M-Pesa payment needs the customer’s approval. After verified payment, complete the order once in HostPinnacle and record its receipt and new expiry.</p>
            <h3>4 · Activate the website</h3>
            <p>Connect only after confirming ownership. Keep existing email records. Check DNS, open the HTTPS site and verify the correct client appears. Renewals normally keep the existing connection.</p>
            <p>Cloudflare settings · {info?.dnsConfigured ? "Present. Check the specific zone before activation." : "Not confirmed. DNS may need manual setup."}</p>
          </details>
          <div className="owner-actions">
            {saved && !dirty && info && (
              <button className="go" onClick={openBilling}>
                {info.test ? "Go to test payment" : "Go to payment"}
              </button>
            )}
            <a
              href="https://github.com/CaLLmeeDdY/ashilaka-portfolio-/blob/main/HOSTING.md"
              target="_blank"
              rel="noreferrer"
            >
              Setup guide <FiExternalLink />
            </a>
          </div>
          {dirty && <p>Save the draft to access checkout.</p>}
        </section>
      )}
      {!manager && <p role="status">{msg}</p>}
      {routeError && <p role="status">{routeError}</p>}
      <div className="host-track">
        <span>{saved && !dirty ? "✓ Saved" : "1 · Save"}</span>
        <span>{info?.live ? "✓ Published" : "2 · Review"}</span>
        <span>{info?.live ? "✓ Link ready" : "3 · Go live"}</span>
      </div>
      <details className="host-help">
        <summary>How to launch in Studio</summary>
        <ol>
          <li>
            Finish editing, save and preview your work. The included address
            uses NETASH hosting on Vercel.
          </li>
          <li>
            {manager
              ? "Only the designated owner can review the public copy and approve publication."
              : "Submit for review. Edwin approves and publishes your changes."}
          </li>
          <li>
            Use View live to check the public page. Copy your link to share it.
            No separate Vercel login or domain purchase is needed.
          </li>
          <li>
            For a custom address, enter it below. Agree on the owner,
            registration and renewal costs before paying. If you own the name,
            skip registration.
          </li>
          <li>
            Only pay an agreed invoice. Choose M-Pesa if offered, approve on
            your phone and keep your reference. If confirmation is delayed, use
            Check payment before retrying.
          </li>
        </ol>
      </details>
      <section>
        <b>1　Included NETASH address</b>
        <p>Hosted on Vercel · No domain purchase needed</p>
        <p>
          {info?.live
            ? "A public version exists. Later edits need approval."
            : !saved
              ? "Save this draft to start."
              : manager
                ? "The owner must review and approve the latest version."
                : "Send the draft to Edwin for approval. You can request a domain below."}
        </p>
        {candidate && <p role="status">{ready ? "Subdomain connected over HTTPS." : info?.live ? "Using the short link until HTTPS is confirmed for " + candidate.slice(8) + "." : "Planned subdomain · " + candidate.slice(8)}</p>}
        <code>{url}</code>
        {ready && <details><summary>Backup link</summary><code>{short}</code><Copy text={short}/></details>}
        {info?.live && (
          <>
            <a target="_blank" rel="noreferrer" href={url}>
              View live ↗{" "}
            </a>
            <Copy key={url} text={url} />
            {typeof navigator.share === "function" && <button onClick={async () => {
              try { await navigator.share({title:d.first,url}); }
              catch(e){ if(e.name!=="AbortError") say("Use Copy to share your address."); }
            }}>Share</button>}
          </>
        )}
        {d.demo && (
          <p>
            Demo mode is on. Publishing still exposes text and images. For a
            real site, turn it off in Profile and verify contact details.
          </p>
        )}
        <button className="go" disabled={manager && !publisher} onClick={review}>
          {manager
            ? !publisher ? "Owner approval required" : approved
              ? "Publish ↗"
              : "Review & publish"
            : "Submit for review"}
        </button>
        {saved && !manager && <button onClick={refresh}>Refresh status</button>}
      </section>
      <section>
        <b>2　Website address</b>
        <p>
          {custom
            ? "Add your own domain when ready. Your NETASH link stays available."
            : "Your included address is ready to use after publication."}
        </p>
        <button aria-expanded={custom} onClick={() => choose(!custom)}>
          {custom ? "Hide domain options" : "Add a custom domain"}
        </button>
        {custom && (
          <>
            <label>
              Preferred domain
              <input
                type="text"
                inputMode="url"
                autoCapitalize="none"
                spellCheck={false}
                disabled={searching}
                value={domain}
                placeholder="yourbusiness.co.ke"
                onBlur={() => {
                  if (hostname(domain) !== domain)
                    edit("domainRequest", hostname(domain));
                }}
                onChange={(e) => {
                  result("");
                  edit("domainRequest", e.target.value.trim().toLowerCase());
                }}
              />
            </label>
            {domain && !valid && (
              <p>
                Enter a public hostname without a page path, spaces or port.
                NETASH and Vercel addresses are reserved.
              </p>
            )}
            {valid && (
              <>
                <button disabled={searching} onClick={search}>
                  {searching ? "Checking…" : "Check availability"}
                </button>
                {lookup && <p role="status">{lookup}</p>}
                <button className="go" onClick={manager ? commit : review}>
                  {manager
                    ? "Save preference"
                    : "Request domain & submit draft"}
                </button>
                <p>
                  {dirty || !saved
                    ? "Save the updated draft before connecting."
                    : "Saved with the draft."}{" "}
                  {manager
                    ? "Confirm the name, owner, registration term and renewal price with the client first."
                    : "Edwin handles registration and connection after you agree on the cost. A request shares the latest draft for review and does not charge you."}
                </p>
                {preferred && <RenewalPlan key={preferred} domain={preferred} />}
                <details>
                  <summary>Register through HostPinnacle</summary>
                  <ol>
                    <li>
                      Already own it? Skip purchase and identify who manages
                      DNS.
                    </li>
                    <li>
                      Otherwise, agree who will register the name. Use{" "}
                      <a
                        href={
                          "https://www.hostpinnacle.co.ke/clients/cart.php?a=add&domain=register&query=" +
                          encodeURIComponent(domain)
                        }
                        target="_blank"
                        rel="noreferrer"
                      >
                        HostPinnacle domain search ↗
                      </a>{" "}
                      and check the spelling, total and renewal fee.
                    </li>
                    <li>
                      Use the agreed owner’s details. Order the domain only if
                      hosting is already provided. Pay once through the agreed
                      channel. Avoid paying the registrar again if Edwin is
                      purchasing on your behalf.
                    </li>
                    <li>
                      Wait for registration confirmation and verify the
                      registrant email if asked. Share DNS access by delegation
                      or enter the records Edwin provides. Never share a
                      password or PIN.
                    </li>
                  </ol>
                </details>
              </>
            )}
          </>
        )}
      </section>
      {dirty && <p>Save changes to open checkout safely.</p>}
      {saved && !dirty && !info && msg && (
        <p>
          Payment status unavailable. Use Refresh status above before paying.
        </p>
      )}
      {saved && !dirty && (!msg || info) && (
        <div tabIndex={-1} aria-label="Hosting payment">
          <Launch
            {...{ slug, token, info, manager, refresh }}
            domain={preferred}
          />
        </div>
      )}
      {(custom || preferred || list.length > 0) && (
        <section>
          <b>4　Connection and HTTPS</b>
          {mapped && info?.live && (
            <p>
              Studio mapped ·{" "}
              <a target="_blank" rel="noreferrer" href={"https://" + domain}>
                Test https://{domain} ↗
              </a>
            </p>
          )}
          {!preferred ? (
            <p>
              Save a valid preferred domain to continue. The included address
              works independently.
            </p>
          ) : !info ? (
            <p>Waiting for hosting status.</p>
          ) : !info.live ? (
            <p>Publish the approved website first.</p>
          ) : manager ? (
            <DNS
              key={preferred}
              domain={preferred}
              {...{ slug, token, refresh, mapped }}
              live={info.live}
              configured={info.configured}
            />
          ) : (
            <p>
              {mapped
                ? "Test the secure address. Report any certificate or routing errors to Edwin."
                : "Use your included address while the domain is being connected. Refresh here for progress. Contact Edwin if an ownership check is required."}
            </p>
          )}
          {manager &&
            list.map((x) => (
              <p key={x.domain}>
                {x.domain}{" "}
                <button
                  onClick={async () => {
                    if (
                      confirm(
                        "Disconnect only Studio routing for " +
                          x.domain +
                          "? DNS, registration and provider billing stay unchanged.",
                      )
                    )
                      try {
                        await api(
                          "domains?slug=eq." +
                            slug +
                            "&domain=eq." +
                            encodeURIComponent(x.domain),
                          token,
                          null,
                          "DELETE",
                        );
                        await refresh();
                      } catch {
                        say("Disconnect failed. Refresh and retry.");
                      }
                  }}
                >
                  Disconnect
                </button>
              </p>
            ))}
        </section>
      )}
    </div>
  );
}
