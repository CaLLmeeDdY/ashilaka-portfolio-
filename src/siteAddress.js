// Existing Studio links keep working even for names reserved by the platform.
const reserved = new Set(('netash www admin client api sites pages assets public iphone ios android hub studio dashboard login signup auth account accounts billing payments pay checkout support help status docs blog mail email smtp pop pop3 imap ftp mx ns ns1 ns2 dns webmail cpanel autodiscover autoconfig localhost staging test dev app cdn static preview portal').split(' '));
export function siteName(s) {
  return typeof s === 'string' && /^[a-z0-9][a-z0-9-]{0,47}[a-z0-9]$/.test(s) &&
    !s.startsWith('xn--') && !reserved.has(s);
}
export function pathFor(s) {
  return s === 'netash' ? '/' : (siteName(s) ? '/' : '/sites/') + s;
}
export function subdomain(s) {
  return siteName(s) ? 'https://' + s + '.netash.co.ke' : '';
}
export function tenant(host) {
  const match = /^([a-z0-9-]+)\.netash\.co\.ke$/.exec(host);
  return match && siteName(match[1]) ? match[1] : null;
}
export function sitePath(path) {
  const old = /^\/sites\/([a-z0-9-]{2,49})(?:\/([a-z0-9-]+))?$/.exec(path);
  const short = /^\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?$/.exec(path);
  const project = old || (short && siteName(short[1]) ? short : null);
  return project ? {slug:project[1],page:project[2]} : null;
}
