import React, { useState, useEffect } from "react";
import { pathFor } from "./store";
export async function launch(token, slug, action, fields = {}) {
  const r = await fetch("/api/launch", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
    },
    body: JSON.stringify({ slug, action, ...fields }),
    signal: AbortSignal.timeout(24000),
  });
  const data = await r.json();
  if (!r.ok) throw Error(data.message);
  return data;
}
export default function Launch({
  token,
  slug,
  saved,
  manager,
  domain,
  valid,
  refresh,
}) {
  const [info, set] = useState(null),
    [note, say] = useState(""),
    [busy, lock] = useState(false);
  const url = "https://netash.co.ke" + pathFor(slug);
  async function check() {
    lock(true);
    try {
      set(await launch(token, slug, "status"));
      say("");
    } catch {
      set(null);
      say("Unable to check hosting. Refresh to try again.");
    } finally {
      lock(false);
    }
  }
  useEffect(() => {
    if (saved) check();
  }, [slug, saved]);
  const order = info?.order;
  async function pay() {
    if (
      !order ||
      !confirm(
        "Open Paystack for KSh " +
          order.kes +
          " for " +
          order.label +
          "? This is a one-time NETASH hosting invoice.",
      )
    )
      return;
    const tab = window.open("about:blank", "_blank");
    if (!tab) return say("Allow a new tab for hosted checkout.");
    tab.opener = null;
    lock(true);
    try {
      const response = await launch(token, slug, "checkout", {
        reference: order.ref,
      });
      tab.location.replace(response.url);
      say("Finish in the Paystack tab. Then refresh status here.");
    } catch (e) {
      tab.close();
      say(e.message);
    } finally {
      lock(false);
    }
  }
  useEffect(() => {
    if (!order) return;
    window.addEventListener("focus", check);
    return () => window.removeEventListener("focus", check);
  }, [slug, order?.ref]);
  return (
    <div className="tip">
      <b>{info?.live ? "Published site" : "Launch checklist"}</b>
      <p>
        {info?.live
          ? "A public version exists. New edits still require approval."
          : !saved
            ? "Save your private draft to begin."
            : manager
              ? "Preview the latest draft, approve it and select Publish."
              : "Submit your draft for Edwin’s approval. Check back here for the link."}
      </p>
      <p>
        Included address
        <br />
        {info?.live ? (
          <a href={url} target="_blank" rel="noreferrer">
            {url} ↗
          </a>
        ) : (
          url
        )}
      </p>
      {info?.live && (
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              say("Address copied.");
            } catch {
              say("Select and copy the address above.");
            }
          }}
        >
          Copy live link
        </button>
      )}
      {order ? (
        <>
          <h3>{order.test ? "Test checkout" : "Hosting invoice"}</h3>
          <p>
            {order.label} · KSh {order.kes.toLocaleString()} · {info.state}
          </p>
          <small>
            One-time payment to NETASH. No automatic renewals or domain
            purchase.
          </small>
          {info.state === "unpaid" && (
            <button disabled={busy} onClick={pay}>
              {order.test ? "Open test checkout" : "Pay with Paystack"}
            </button>
          )}
          {info.state === "pending" && (
            <p>Check your previous payment with Edwin before trying again.</p>
          )}
        </>
      ) : (
        info && (
          <p>No hosting invoice is configured. No payment is taken here.</p>
        )
      )}
      {saved && (
        <button disabled={busy} onClick={check}>
          Refresh status
        </button>
      )}
      {manager && info?.configured && valid && (
        <button
          disabled={busy || !info.live}
          onClick={async () => {
            if (
              !confirm(
                "Add " +
                  domain +
                  " to the production Vercel project and map it to " +
                  slug +
                  " when verified? Confirm the client controls this domain.",
              )
            )
              return;
            lock(true);
            try {
              const answer = await launch(token, slug, "connect", { domain });
              await refresh();
              say(answer.message);
            } catch (e) {
              say(e.message);
            } finally {
              lock(false);
            }
          }}
        >
          Connect through Vercel
        </button>
      )}
      <p role="status">{busy ? "Checking…" : note}</p>
    </div>
  );
}
