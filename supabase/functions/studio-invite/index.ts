// Authenticate the caller with Auth and their RLS-protected Studio owner record.
// The service key is used only after the owner and exact membership are verified.
const url = Deno.env.get("SUPABASE_URL")!;
const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
const cors = {
  "Access-Control-Allow-Origin": "https://netash.co.ke",
  "Access-Control-Allow-Headers": "authorization,apikey,content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};
const reply = (status: number, message: string) =>
  Response.json({ message }, { status, headers: cors });
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const authorization = req.headers.get("authorization");
  if (req.method !== "POST" || !authorization?.startsWith("Bearer "))
    return reply(401, "Sign in as the owner.");
  try {
    const headers = { apikey: anon, Authorization: authorization };
    const user = await fetch(url + "/auth/v1/user", { headers });
    if (!user.ok) return reply(401, "Sign in again.");
    const { id: uid, email: sender } = await user.json();
    const access = await fetch(url + "/rest/v1/studio_access?select=account", {
      headers,
    });
    if (
      !access.ok ||
      !(await access.json()).some((x: { account: string }) => x.account === uid)
    )
      return reply(403, "Owner only.");
    const { id } = await req.json();
    if (typeof id !== "string" || !/^[-a-f0-9]{36}$/.test(id))
      return reply(400, "Select a client.");
    const membership = await fetch(
      url + "/rest/v1/studio_clients?select=email,slug&id=eq." + id,
      { headers },
    );
    if (!membership.ok) return reply(403, "Check access.");
    const [client] = await membership.json();
    if (
      !client ||
      client.slug === "netash" ||
      client.email === sender?.toLowerCase()
    )
      return reply(400, "Select a client other than the owner.");
    const target =
      "?redirect_to=" + encodeURIComponent("https://netash.co.ke/admin");
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const send = (path: string, body: Record<string, unknown>) =>
      fetch(url + "/auth/v1/" + path + target, {
        method: "POST",
        headers: {
          apikey: key,
          Authorization: "Bearer " + key,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(9000),
      });
    let r = await send("invite", { email: client.email });
    if (r.status === 422 || r.status === 400) {
      const detail = await r.json();
      if (
        ["email_exists", "user_already_exists"].includes(detail.error_code) ||
        /already.*registered/i.test(detail.msg || detail.message || "")
      )
        r = await send("otp", { email: client.email, create_user: false });
    }
    if (r.ok)
      return reply(
        200,
        "Email accepted for sending. Delivery is not confirmed.",
      );
    if (r.status === 429)
      return reply(
        429,
        "Email rate limit reached. Wait before resending or share a private link.",
      );
    return reply(
      502,
      "Invitation not confirmed. Check Supabase email settings or share a private link.",
    );
  } catch {
    return reply(
      503,
      "Could not confirm sending. Check the address and email configuration.",
    );
  }
});
