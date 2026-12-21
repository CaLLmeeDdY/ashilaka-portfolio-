import React, { useEffect, useState } from "react";
import { LoginArt } from "./Identity";
import { api } from "./store";

export default function Recovery({ client, initial, email, back }) {
  const [mode, setMode] = useState(initial?.token ? "checking" : "request");
  const [message, say] = useState(
    initial?.error ? "This link is invalid or expired. Request a new one." : "",
  );
  const [busy, lock] = useState(false);
  const [account, identify] = useState("");
  useEffect(() => {
    if (!initial?.token) return;
    let active = true;
    api("/auth/v1/user", initial.token)
      .then((user) => {
        if (!user.email) throw Error();
        if (active) {
          identify(user.email);
          setMode("reset");
        }
      })
      .catch(() => {
        if (active) {
          setMode("request");
          say(
            "Could not verify this link. Check your connection or request a new link.",
          );
        }
      });
    return () => {
      active = false;
    };
  }, [initial]);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const form = new FormData(e.currentTarget);
    lock(true);
    say("");
    try {
      if (mode === "request") {
        await api(
          "/auth/v1/recover?redirect_to=" +
            encodeURIComponent("https://netash.co.ke/admin"),
          null,
          { email: form.get("email").trim() },
        );
        setMode("sent");
      } else if (mode === "reset") {
        const password = form.get("password");
        if (password !== form.get("confirm"))
          return say("Passwords do not match.");
        await api("/auth/v1/user", initial.token, { password }, "PUT");
        setMode("done");
        api("/auth/v1/logout?scope=local", initial.token, {}).catch(() => {});
      }
    } catch (err) {
      say(
        mode === "reset"
          ? "Could not change the password. Use a different strong password or request a fresh link."
          : err.message,
      );
    } finally {
      lock(false);
    }
  }
  const title = {
    request: "Reset password",
    sent: "Check your email",
    checking: "Checking link…",
    reset: initial?.invite ? "Accept invitation" : "New password",
    done: "Password updated",
  };
  return (
    <main className={"st gate entry studio-login " + (client ? "client-entry" : "")}>
      <div className="entry-box">
      <LoginArt client={client} />
      <form className="access-form access-recovery" aria-labelledby="access-title" aria-busy={busy} onSubmit={submit} key={mode}>
        <h1 id="access-title" aria-live="polite">
          {title[mode]}
          <span>.</span>
        </h1>
        {mode === "request" && (
          <>
            <p>Enter your NETASH email to receive a password reset link.</p>
            <label>
              Email
              <input
                type="email"
                name="email"
                defaultValue={email}
                autoComplete="email"
                required
              />
            </label>
            <button disabled={busy} className="go">
              {busy ? "Sending…" : "Send reset link"}
            </button>
          </>
        )}
        {mode === "sent" && (
          <p>
            If that address is registered, open the latest reset email and
            follow its link. Check your spam folder too.
          </p>
        )}
        {mode === "reset" && (
          <>
            <p>
              {initial?.invite
                ? "Set a password to review your project as "
                : "This also changes the Technician Hub password for "}
              <strong>{account}</strong>. Use at least 12 characters.
            </p>
            <label>
              New password
              <input
                type="password"
                name="password"
                autoComplete="new-password"
                required
                minLength={12}
              />
            </label>
            <label>
              Confirm password
              <input
                type="password"
                name="confirm"
                autoComplete="new-password"
                required
                minLength={12}
              />
            </label>
            <button className="go" disabled={busy}>
              {busy
                ? "Updating…"
                : initial?.invite
                  ? "Set password"
                  : "Update password"}
            </button>
          </>
        )}
        {mode === "done" && <p>Sign in again with your new NETASH password.</p>}
        <p role="status">{message}</p>
        <button type="button" disabled={busy} onClick={back}>
          Back to sign in
        </button>
      </form>
      </div>
    </main>
  );
}
