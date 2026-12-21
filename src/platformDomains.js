// Fixed NETASH project only. Never accept a DNS zone or a target hostname from a client.
export const wildcard = "*.netash.co.ke";
export async function attachWildcard({call,key,project,team}) {
  const path = "/projects/" + encodeURIComponent(project) + "/domains";
  const query = team ? "?teamId=" + encodeURIComponent(team) : "";
  const endpoint = "https://api.vercel.com";
  const existing = await call(endpoint+"/v9"+path+"/"+wildcard+query,key);
  const result = existing.status === 404
    ? await call(endpoint+"/v10"+path+query,key,{name:wildcard})
    : existing;
  if (!result.ok || result.data?.name !== wildcard || result.data.redirect ||
      result.data.gitBranch || result.data.customEnvironmentId)
    return {error:"Check production project access and the wildcard domain in Vercel. Existing routes were not replaced."};
  return {message: result.data.verified
      ? "Vercel has the wildcard. Check DNS and HTTPS on a published project."
      : "Vercel needs ownership verification. Check Settings → Domains before updating DNS."};
}
