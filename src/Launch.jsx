import React, { useState, useEffect } from "react";
import { mobile } from "./hostnames";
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
  info,
  manager,
  domain,
  refresh,
  standalone = false,
}) {
  const [service, setService] = useState("");
  const [phone, setPhone] = useState(""),
    [busy, lock] = useState(false),
    [note, say] = useState(""),
    [until, watch] = useState(0);
  const order = info?.order,
    state = info?.state;
  const mismatch = order?.domain && !order.included && domain !== order.domain;
  const [connection, report] = useState("");
  useEffect(() => {
    if (
      !order?.automatic ||
      order.finished ||
      info.mapped ||
      mismatch ||
      state !== "paid"
    )
      return;
    let stopped = false,
      timer,
      tries = 0;
    async function resume() {
      if (stopped) return;
      try {
        const answer = await launch(token, slug, "activate", {
          reference: order.ref,
          domain,
        });
        if (stopped) return;
        report(answer.message);
        if (answer.mapped) {
          await refresh();
          return;
        }
      } catch {
        if (!stopped)
          report("Payment confirmed. Checking the connection again soon.");
      }
      if (!stopped && ++tries < 20) timer = setTimeout(resume, 30000);
    }
    resume();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [
    order?.ref,
    order?.automatic,
    order?.finished,
    info?.mapped,
    mismatch,
    state,
    domain,
    token,
    slug,
  ]);
  useEffect(() => {
    if (
      !order ||
      !["unpaid", "pending", "unconfirmed"].includes(state) ||
      (!until && state !== "pending")
    )
      return;
    const limit = until || Date.now() + 180000;
    const t = setInterval(() => {
      if (Date.now() > limit) {
        clearInterval(t);
        watch(0);
        return;
      }
      if (!document.hidden && !busy) refresh();
    }, 12000);
    return () => clearInterval(t);
  }, [order?.ref, state, until, busy, domain]);
  useEffect(() => {
    watch(0);
    say("");
    setPhone("");
  }, [order?.ref]);
  useEffect(() => {
    if (state === "paid" || state === "test payment") {
      watch(0);
      say("");
    }
  }, [state]);
  async function act(action, fields = {}) {
    if (busy) return;
    const checkout = action === "checkout";
    lock(true);
    say("");
    if (action === "stk" || action === "simulate" || checkout)
      watch(Date.now() + 180000);
    try {
      const result = await launch(token, slug, action, {
        reference: order?.ref,
        ...fields,
      });
      if (checkout) {
        window.location.assign(result.url);
        return;
      }
      say(result.message || "Finish checkout and return to check the result.");
      await refresh();
    } catch (e) {
      say(e.message);
    } finally {
      lock(false);
    }
  }
  const number = mobile(phone);
  return (
    <section>
      <b>{standalone ? "Hosting invoice" : "3　Payment"}</b>
      {!info ? (
        <p>Checking payment status…</p>
      ) : !order ? (
        <>
          <p>No invoice due. Your included address needs no domain purchase.</p>
          {manager && info.test && (
            <>
              <p>
                Create a practice invoice for this project, then run the M-Pesa
                simulation. Project editors can see the invoice. No money moves.
              </p>
              <button
                className="go"
                disabled={busy}
                onClick={() => act("practice")}
              >
                Create KSh 100 test invoice
              </button>
            </>
          )}
          {manager &&
            (info.payments ? (
              domain ? (
                <details>
                  <summary>Prepare a client invoice</summary>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const f = new FormData(e.currentTarget),
                        kes = Number(f.get("kes")),
                        label = service || String(f.get("label")).trim(),
                        automatic = !service && f.has("auto");
                      if (
                        confirm(
                          "Show a " +
                            (info.test ? "TEST" : "LIVE") +
                            " invoice for KSh " +
                            kes +
                            " to assigned editors for " +
                            domain +
                            " for " + label + "? " +
                            (automatic
                              ? "Verified payment will connect the domain and add missing website DNS where authorised."
                              : "No payment prompt will be sent."),
                        )
                      )
                        act("offer", {
                          domain,
                          kes,
                          label,
                          test: info.test,
                          automatic,
                          owned: automatic,
                          rev: info.rev,
                        });
                    }}
                  >
                    <label>Invoice purpose
                      <select value={service} onChange={e=>setService(e.target.value)}>
                        <option value="">Hosting or connection</option>
                        <option>Domain registration · 1 year</option>
                        <option>Domain renewal · 1 year</option>
                      </select>
                    </label>
                    {service ? <p>Confirm the registrar price, term and customer approval first. After payment you must complete this order manually in HostPinnacle. No DNS change will be made.</p> : <label>
                      Agreed service and term
                      <input
                        name="label"
                        maxLength="100"
                        required
                        minLength="2"
                        placeholder="Domain setup · one year"
                      />
                    </label>}
                    <label>
                      Full amount in KSh
                      <input
                        name="kes"
                        type="number"
                        required
                        min="1"
                        max="1000000"
                      />
                    </label>
                    {!service && info.live && info.configured && !info.test && (
                      <label>
                        <input
                          style={{ width: "auto" }}
                          type="checkbox"
                          name="auto"
                        />{" "}
                        I verified ownership and approve connecting {domain} to
                        the current published version after payment, including
                        adding missing website DNS in authorised zones.
                      </label>
                    )}
                    <button disabled={busy}>
                      Issue {info.test ? "test" : "client"} invoice
                    </button>
                  </form>
                </details>
              ) : (
                !info.test && (
                  <p>Save a domain in Hosting to issue a client invoice.</p>
                )
              )
            ) : (
              <p>
                Paystack is not configured. Agree a payment method separately
                and record confirmed receipts in Business.
              </p>
            ))}
        </>
      ) : (
        <>
          <h3>
            {order.test ? "TEST · " : ""}KSh {order.kes.toLocaleString()} ·{" "}
            {state}
          </h3>
          <p>
            {order.label}{" "}
            {order.domain && !order.included && "· " + order.domain}
          </p>
          <small>Reference {order.ref}</small>
          <p>
            {order.test
              ? "Test only. Use Paystack test details. No real money or hosting changes."
              : order.automatic
                ? "After payment Studio will connect this owned domain to the approved site. Registration and renewal are separate."
                : ["Domain registration · 1 year", "Domain renewal · 1 year"].includes(order.label)
                  ? "One-time payment. Edwin must confirm completion with HostPinnacle separately. Future renewals need fresh approval."
                  : "One-time invoice. Confirm registration and DNS arrangements with Edwin."}
          </p>
          {mismatch && (
            <p>
              The invoice belongs to a different or unsaved domain. Confirm the
              address with Edwin before paying.
            </p>
          )}
          {state === "unpaid" && !mismatch && !until && (
            <>
              {order.test && info.simulate && (
                <div className="sandbox-charge">
                  <p>
                    Paystack test number <strong>+254 710 000 000</strong>. No
                    phone prompt, PIN or real charge.
                  </p>
                  <button
                    className="go"
                    disabled={busy}
                    onClick={() =>
                      act("simulate", { confirmed: true, kes: order.kes })
                    }
                  >
                    Simulate M-Pesa · KSh {order.kes.toLocaleString()}
                  </button>
                </div>
              )}
              {!order.test && info.stk && (
                <>
                  <label>
                    Your M-Pesa number
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="07… or 2547…"
                    />
                  </label>
                  <button
                    disabled={!number || busy}
                    className="go"
                    onClick={() => {
                      if (
                        confirm(
                          "Send " +
                            "a LIVE" +
                            " M-Pesa prompt to " +
                            number +
                            " for KSh " +
                            order.kes +
                            " payable to NETASH for " +
                            order.label +
                            "? Confirm this is your number.",
                        )
                      )
                        act("stk", {
                          confirmed: true,
                          phone: number,
                          kes: order.kes,
                        });
                    }}
                  >
                    Pay by M-Pesa STK
                  </button>
                  <p>
                    Approve only on your phone after checking the recipient and
                    amount. Never enter your PIN in Studio.
                  </p>
                </>
              )}
              <button
                disabled={busy}
                onClick={() => {
                  if (
                    confirm(
                      "Open " +
                        (order.test ? "test" : "live") +
                        " Paystack checkout for KSh " +
                        order.kes +
                        " and return here automatically?",
                    )
                  )
                    act("checkout");
                }}
              >
                Continue to Paystack
              </button>
            </>
          )}
          {state === "paid" ? (
            <p>
              Payment confirmed. Keep your reference.{" "}
              {order.automatic && !info.mapped && connection}
            </p>
          ) : state === "test payment" ? (
            <p className="payment-confirmed" role="status">
              Test payment confirmed. No funds collected.
            </p>
          ) : (
            <>
              {(until > 0 ||
                state === "pending" ||
                state === "unconfirmed") && (
                <p role="status">
                  Do not pay again. Check the transaction with Edwin if
                  confirmation is delayed.
                </p>
              )}
              <button disabled={busy} onClick={refresh}>
                Check payment
              </button>
            </>
          )}
          {manager &&
            order.domain &&
            ["paid", "test payment", "unpaid"].includes(state) &&
            !until && (
              <button
                disabled={busy}
                onClick={() => {
                  if (
                    confirm(
                      "Archive this invoice only after reconciling all attempts. This does not refund or cancel a provider transaction.",
                    )
                  )
                    act("retire");
                }}
              >
                Archive invoice
              </button>
            )}
        </>
      )}
      <p role="status">{busy ? "Checking…" : note}</p>
    </section>
  );
}
