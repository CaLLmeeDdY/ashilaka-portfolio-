import React, { useState, useEffect } from "react";
import { api } from "./store";
export function Clients({ slug, token, saved }) {
  const [rows, set] = useState([]),
    [note, say] = useState(""),
    [busy, wait] = useState(false);
  const path = "clients?slug=eq." + slug;
  async function run(action, message = "") {
    wait(true);
    say("");
    try {
      if (action) {
        const updated = await action();
        if (!updated?.length)
          throw Error("Access entry unchanged. Refresh the list.");
      }
      set(await api(path + "&select=email,account&order=created.desc", token));
      say(message);
    } catch (err) {
      say(
        "Could not update access. Check the address, existing entries and connection. " +
          err.message,
      );
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (saved) run();
  }, [saved, slug]);
  if (!saved) return <p>Save this client site before assigning access.</p>;
  return (
    <>
      <div className="tip">
        <b>Access to /sites/{slug}</b>
        <p>
          Each editor can see this site’s drafts, photos and history, change
          payment details, publish or unpublish. Check the email carefully.
        </p>
      </div>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const email = form.elements.clientEmail.value.trim().toLowerCase();
          if (
            !confirm(
              "Give " +
                email +
                " editor and publishing access to " +
                slug +
                "?",
            )
          )
            return;
          await run(
            () => api("clients", token, { slug, email }),
            "Access reserved. Share the sign-in link below.",
          );
          form.reset();
        }}
      >
        <label>
          Client email
          <input name="clientEmail" type="email" required maxLength={254} />
        </label>
        <button className="go" disabled={busy}>
          Grant access
        </button>
      </form>
      <p role="status">{note}</p>
      <p>
        Share https://netash.co.ke/admin yourself. New clients choose Create
        client account and confirm their email. Existing NETASH users sign in
        with the assigned address. Granting access sends no message.
      </p>
      <button
        onClick={() =>
          navigator.clipboard
            .writeText("https://netash.co.ke/admin")
            .then(() => say("Link copied."))
            .catch(() => say("Copy the address above."))
        }
      >
        Copy login link
      </button>
      {rows.map(({ email, account }) => (
        <div className="tip" key={email}>
          <b>{email}</b>
          <p>{account ? "Active editor" : "Awaiting verified sign-in"}</p>
          <button
            disabled={busy}
            onClick={() => {
              if (confirm("Remove " + email + " from " + slug + "?"))
                run(
                  () =>
                    api(
                      path + "&email=eq." + encodeURIComponent(email),
                      token,
                      undefined,
                      "DELETE",
                    ),
                  "Access removed.",
                );
            }}
          >
            Revoke
          </button>
        </div>
      ))}
    </>
  );
}
