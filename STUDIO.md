# NETASH Studio

Open /admin on the production site. Use your existing NETASH Field Beta email and password. Only an account explicitly added to studio_access may edit. Never share your account or add clients to this table. Every editor has access to the whole site collection. Use a trusted device, save regularly and sign out afterwards. A refresh ends the in-memory editor session.

## First change

Select netash, edit Profile, then Preview. Return with Edit draft. Save draft keeps the change private. Publish makes the entire document public, including fields hidden from layout. Keep confidential data out of published content. Refresh the public URL in another window to check it. History keeps the last 15 published copies per site. Restore into the editor, preview, then publish. Export draft downloads JSON including any embedded pictures. Upload images for owned material only. Keep the document below 2.35 MB. Large images can be linked using HTTPS.

## Client projects

Choose + Client site and enter a unique lowercase slug such as lake-hotel. Choose a starter, replace all sample text, enter a contact email, save, preview and publish. The URL is /sites/lake-hotel on the active host. The client pages share a layout with different starting content and colours. Only the owner manages them. Unpublish removes a live client page. Removing the root publication restores the bundled portfolio. Search fields update the browser after page load. Static social metadata is still set in index.html. Custom domains, client logins, billing and subscription enforcement are separate work.

## Maintenance

Use npm ci, npm run dev, npm run build and npm run preview. Vercel rewrites are in vercel.json. Keep the GitHub release and existing Flutter project separate. Edit the APK URL, version, button, checksum and notes together. The root falls back to the bundled original when the backend cannot be reached. Do not rely on hiding an outdated download to revoke it. Remove an unsafe asset at its source.

The schema in studio.sql is a one-time reference for a fresh database only. Production is already provisioned. Back up all studio tables privately. Use a verified Auth user UUID to provision an operator via a trusted database console. No service keys belong in the frontend. src/store.js contains the public endpoint and publishable client key. RLS protects drafts and writes. Use separate projects or tenant-specific policies before delegating client editing.

Before commercial use check Vercel plan eligibility, client ownership, hosting budget, content rights and privacy obligations. No paid service is activated by this code.
