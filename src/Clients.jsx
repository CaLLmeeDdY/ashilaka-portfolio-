import React, { useState, useEffect } from "react";
import { api, host, apikey } from "./store";
import { publicCopy } from "./publication";
import { PublicSite } from "./main";

export function Clients({ slug, token, saved, d }) {
  const [rows, set] = useState([]),
    [notes, inbox] = useState([]),
    [note, say] = useState(""),
    [busy, wait] = useState(false),
    [project, name] = useState(d.projectName || d.first || slug),
    [link, share] = useState(""),
    [stamp, updated] = useState("");
  const path = "clients?slug=eq." + slug;
  async function refresh() {
    const [clients, requests, reviews] = await Promise.all([
      api(
        path +
          "&select=id,email,client_name,account,can_edit,valid_until&order=created.desc",
        token,
      ),
      api("feedback?slug=eq." + slug + "&order=created.desc", token),
      api("reviews?slug=eq." + slug + "&select=project,updated", token),
    ]);
    set(clients);
    inbox(requests);
    if (reviews.length) {
      name(reviews[0].project);
      updated(reviews[0].updated);
    }
  }
  async function run(action) {
    if (busy) return;
    wait(true);
    say("");
    try {
      const message = await action?.();
      await refresh();
      say(message || "");
    } catch (err) {
      say(err.message);
      try {
        await refresh();
      } catch {}
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (saved) run();
  }, [saved, slug]);
  if (!saved) return <p>Save your project before adding a client.</p>;
  async function snapshot() {
    if (!project.trim()) throw Error("Enter a project name.");
    const body = publicCopy(d);
    if (new Blob([JSON.stringify(body)]).size > 11500000)
      throw Error(
        "Use fewer images or smaller files for this review (11.5 MB maximum).",
      );
    await api("reviews?on_conflict=slug", token, {
      slug,
      project: project.trim(),
      body,
      updated: new Date().toISOString(),
    });
    return "Private preview updated. The public site is unchanged.";
  }
  async function send(id) {
    try {
      const r = await fetch(host + "/functions/v1/studio-invite", {
        method: "POST",
        headers: {
          apikey,
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id }),
        signal: AbortSignal.timeout(20000),
      });
      const data = await r.json();
      return (
        data.message || "Delivery not confirmed. Use a private review link."
      );
    } catch {
      return "Email not confirmed. Choose New private link to send from your own email.";
    }
  }
  return (
    <>
      <div className="tip">
        <b>Edwin Ashilaka · Super admin</b>
        <p>
          Editors can change this entire draft and upload photos. Reviewers and
          private links only see shared previews. Only Edwin can publish.
        </p>
      </div>
      <fieldset disabled={busy}>
        <label>
          Project name
          <input
            value={project}
            onChange={(e) => name(e.target.value)}
            maxLength={120}
          />
        </label>
        <button onClick={() => run(snapshot)}>Update private preview</button>
        <p>
          {stamp
            ? "Last shared " + new Date(stamp).toLocaleString()
            : "No preview shared yet."}
        </p>
        <h3>Add new client</h3>
        <p>
          Clients set a password from their invitation, then sign in at{" "}
          <a href="/client" target="_blank" rel="noreferrer">
            netash.co.ke/client
          </a>
          . A private preview link only allows comments.
        </p>
        <button
          onClick={() =>
            (
              navigator.clipboard?.writeText("https://netash.co.ke/client") ||
              Promise.reject()
            ).then(
              () => say("Client sign-in address copied."),
              () => say("Copy https://netash.co.ke/client"),
            )
          }
        >
          Copy client sign-in link
        </button>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = e.currentTarget;
            const email = f.elements.clientEmail.value.trim().toLowerCase(),
              client_name = f.elements.clientName.value.trim();
            if (
              !client_name ||
              !project.trim() ||
              !confirm(
                "Share the current preview with this project’s reviewers and send an invitation to " +
                  email +
                  " for " +
                  project +
                  " with " +
                  f.elements.permission.selectedOptions[0].text +
                  " access" +
                  "?",
              )
            )
              return;
            run(async () => {
              if (rows.some((x) => x.email === email))
                throw Error("Already assigned. Use Resend invite.");
              await snapshot();
              const [record] = await api("clients", token, {
                slug,
                email,
                client_name,
                can_edit: f.elements.permission.value === "edit",
              });
              f.reset();
              return await send(record.id);
            });
          }}
        >
          <label>
            Client name
            <input name="clientName" required maxLength={100} />
          </label>
          <label>
            Client email
            <input name="clientEmail" type="email" required maxLength={254} />
          </label>
          <label>
            Access
            <select name="permission">
              <option value="edit">Draft editor</option>
              <option value="review">Review only</option>
            </select>
          </label>
          <button className="go">Create client &amp; send invite</button>
        </form>
        <p role="status">{busy ? "Working…" : note}</p>
        {link && (
          <div className="tip">
            Anyone with this link can view this project and comment for seven
            days. Share privately.
            <input
              aria-label="Private review link"
              readOnly
              value={link.url}
              onFocus={(e) => e.target.select()}
            />
            <button
              onClick={() =>
                navigator.clipboard
                  .writeText(link.url)
                  .then(() => say("Link copied."))
                  .catch(() => say("Select and copy the link above."))
              }
            >
              Copy link
            </button>
            <button
              onClick={() => {
                window.location.href =
                  "mailto:" +
                  encodeURIComponent(link.email) +
                  "?subject=" +
                  encodeURIComponent("Review " + project) +
                  "&body=" +
                  encodeURIComponent(
                    "Hello " +
                      link.client_name +
                      ",\n\nHere is your private preview of " +
                      project +
                      ". Open it and choose Request changes to send me your comments. This link expires in seven days. Please keep it private.\n\n" +
                      link.url +
                      "\n\nEdwin Ashilaka • NETASH",
                  );
              }}
            >
              Open email draft
            </button>
          </div>
        )}
        {rows.map(
          ({ id, email, client_name, account, can_edit, valid_until }) => (
            <div className="tip" key={id}>
              <b>{client_name}</b>
              <p>
                {email}
                <br />
                {account ? "Active" : "Awaiting sign-in"} ·{" "}
                {can_edit ? "Draft editor" : "Review only"}
              </p>
              <button
                onClick={() => {
                  if (
                    confirm(
                      "Change access for " +
                        email +
                        " to " +
                        (can_edit ? "review only" : "draft editing") +
                        "?",
                    )
                  )
                    run(async () => {
                      await api(
                        "clients?id=eq." + id,
                        token,
                        { can_edit: !can_edit },
                        "PATCH",
                      );
                      return "Access updated. Sign in again to refresh the workspace.";
                    });
                }}
              >
                {can_edit ? "Make review-only" : "Allow editing"}
              </button>
              <p></p>
              <div className="tools">
                <button
                  onClick={() => {
                    if (confirm("Send a new invitation to " + email + "?"))
                      run(() => send(id));
                  }}
                >
                  Resend invite
                </button>
                <button
                  onClick={() =>
                    run(async () => {
                      const key = await api(
                        "/rest/v1/rpc/studio_review_link",
                        token,
                        { client_id: id, enabled: true },
                      );
                      share({
                        url: "https://netash.co.ke/client#review=" + key,
                        email,
                        client_name,
                      });
                      return (
                        "Private link ready for " +
                        client_name +
                        ". Any previous link has expired."
                      );
                    })
                  }
                >
                  New private link
                </button>
                {Date.parse(valid_until) > Date.now() && (
                  <button
                    onClick={() =>
                      run(async () => {
                        await api("/rest/v1/rpc/studio_review_link", token, {
                          client_id: id,
                          enabled: false,
                        });
                        share("");
                        return "Link disabled.";
                      })
                    }
                  >
                    Disable link
                  </button>
                )}
                <button
                  onClick={() => {
                    if (confirm("Revoke access and links for " + email + "?"))
                      run(async () => {
                        await api(
                          "clients?id=eq." + id,
                          token,
                          undefined,
                          "DELETE",
                        );
                        share("");
                        return "Review access removed.";
                      });
                  }}
                >
                  Revoke
                </button>
              </div>
            </div>
          ),
        )}
        <h3>Change requests · {notes.filter((n) => !n.done).length} open</h3>
        <button onClick={() => run()}>Refresh requests</button>
        {notes.map((n) => (
          <div key={n.id} className="tip">
            <b>
              {n.client_name} · {n.done ? "Done" : "Open"}
            </b>
            <p>{n.message}</p>
            <small>{new Date(n.created).toLocaleString()}</small>
            <br />
            <button
              onClick={() =>
                run(async () => {
                  await api(
                    "feedback?id=eq." + n.id,
                    token,
                    { done: !n.done },
                    "PATCH",
                  );
                })
              }
            >
              {n.done ? "Reopen" : "Mark done"}
            </button>
          </div>
        ))}
      </fieldset>
    </>
  );
}

export function Review({ token, ticket, sites = [], back }) {
  const [site, select] = useState(sites[0]?.slug || null),
    [preview, show] = useState(null),
    [page, go] = useState(""),
    [note, say] = useState(""),
    [writing, open] = useState(false),
    [busy, wait] = useState(false);
  const request = (message) =>
    api("/rest/v1/rpc/studio_portal", token, {
      ticket: ticket || null,
      site,
      note: message || null,
    });
  useEffect(() => {
    let active = true;
    show(null);
    say("");
    go("");
    request()
      .then((v) => {
        if (active) show(v);
      })
      .catch(() => {
        if (active)
          say("Review unavailable. Ask Edwin for a fresh invitation.");
      });
    return () => {
      active = false;
    };
  }, [site]);
  return (
    <div className="review-room">
      <div className="review-nav">
        <strong>NETASH · Client review</strong>
        {sites.length > 1 ? (
          <select
            aria-label="Review project"
            value={site}
            onChange={(e) => {
              open(false);
              select(e.target.value);
            }}
          >
            {sites.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.project}
              </option>
            ))}
          </select>
        ) : (
          <span>{preview?.project}</span>
        )}
        {preview && (
          <button onClick={() => open(!writing)}>
            {writing ? "Close" : "Request changes"}
          </button>
        )}
        <button
          onClick={() => {
            if (back) return back();
            if (token)
              api("/auth/v1/logout?scope=local", token, {}).catch(() => {});
            location.replace("/client");
          }}
        >
          {back ? "My websites" : "Client sign in"}
        </button>
        {writing && preview && (
          <form
            key={site}
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              const form = e.currentTarget;
              const message = form.elements.message.value.trim();
              if (!message) return;
              wait(true);
              say("");
              try {
                await request((page ? "[" + page + "] " : "") + message);
                say("Request sent to Edwin.");
                form.reset();
                open(false);
              } catch {
                say("Could not send. Check access and try again.");
              } finally {
                wait(false);
              }
            }}
          >
            <label>
              What would you like Edwin to change?
              <textarea
                name="message"
                rows="3"
                maxLength={1900}
                required
                placeholder="Please replace the cover photo and move the menu higher."
              />
            </label>
            <button disabled={busy}>Send request</button>
          </form>
        )}
        <small role="status">
          {note || (!preview ? "Opening your preview…" : "Preview only")}
        </small>
      </div>
      {preview && (
        <div
          onClickCapture={(e) => {
            const a = e.target.closest("a");
            if (a?.hasAttribute("data-page")) {
              e.preventDefault();
              go(a.dataset.page);
              window.scrollTo(0, 0);
            } else if (a && !a.getAttribute("href")?.startsWith("#"))
              e.preventDefault();
          }}
        >
          <PublicSite
            key={preview.slug + page}
            data={preview.body}
            slug={preview.slug}
            previewPage={page}
          />
        </div>
      )}
    </div>
  );
}
