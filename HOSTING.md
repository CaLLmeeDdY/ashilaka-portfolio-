# NETASH Studio • Hosting guide

## For a client

1. Open https://netash.co.ke/client, sign in, choose the assigned site and open Hosting. Editing permission is required. If you only need a NETASH link, submit for review and stop here. Edwin can publish after previewing your site.
2. Enter the exact address you want, for example yourbusiness.co.ke. Check availability and choose Request domain & submit draft. This shares the draft with Edwin. It does not reserve the name or charge you.
3. Tell Edwin whether you already own it. Agree on the owner, upfront price, renewal date, renewal price, email arrangements and who will pay the registrar. Existing domains do not need to be purchased again.
4. If Edwin issues a NETASH invoice, review the spelling and amount. When M-Pesa is enabled, enter your own number, confirm and approve only the expected prompt on your phone. Never type your PIN into Studio. Otherwise use the agreed method. Keep the reference. Do not pay twice if the network is slow.
5. Return to Hosting and refresh. A confirmed NETASH payment and a registered domain are different milestones. Keep using the included address until the custom link and HTTPS work.

## For Edwin

1. Check the submission, name, registrant and current control of the website and email. Preview and approve the site. Publish only after client approval. Confirm the included link in a signed-out browser.
2. Agree the price in writing. An owner can issue one active KES invoice per saved project when Paystack is configured. An existing NETASH_HOSTING_INVOICES entry takes precedence. New payments go to the configured NETASH merchant, not automatically to the registrar. Record settled hosting receipts in Business separately if required. Do not double count.
3. For a new domain use the [HostPinnacle registration page](https://www.hostpinnacle.co.ke/clients/cart.php?a=add&domain=register). Verify availability directly, especially for .ke extensions. Vercel prices are not HostPinnacle quotes. Use the agreed registrant and a recovery email they control. Complete the registrar's verification. If the client paid you to handle this, do not ask them to pay again. No registrar credentials, purchase, transfer or renewal automation is included.
4. Save a backup of current DNS and check which nameservers are authoritative. Choose Connect through Vercel if enabled. Confirm ownership and project. Add the required verification TXT record at the authoritative provider if asked. Use the displayed website records, or check Vercel Settings → Domains for the exact host and values. Keep mail records intact.
5. For a configured Cloudflare zone, review the proposed A or CNAME. Add missing DNS record only if appropriate. Studio will not replace a conflicting record or switch nameservers. At other providers, have the DNS owner enter the records. Use Copy for the instructions.
6. Leave the Hosting panel open for automatic checks every 30 seconds or reopen and connect again. Routing is added once Vercel reports ownership verified and DNS configured. With no Vercel integration, follow the manual checklist and confirm mapping after checking the provider. Open HTTPS and test a nested page. Set up www separately or redirect it. Disconnect removes only the NETASH route.
7. Reconcile pending payments in Paystack before retries. A declined or stale reference may require provider review. Archive only after reconciliation. Retain payment and renewal records separately. Never issue a replacement invoice to collect an already-paid amount.

## Production setup • private Vercel environment variables

Do not commit secrets or put them in editable pages. Use the correct production Vercel project and redeploy after changes.

- The database migration studio-hosting.sql adds the project invoice table. It is already applied on the existing project. For a fresh instance apply after the Studio approval migration.
- Set NETASH_VERCEL_PROJECT and a scoped NETASH_VERCEL_TOKEN. Use NETASH_VERCEL_TEAM for a team project as required. Verify against a controlled test domain before client use.
- Optional DNS writing requires NETASH_DNS_TOKEN with DNS read and edit limited to the relevant Cloudflare zones. NETASH_DNS_ZONES is a JSON map of exact zone name to its 32-character zone ID. For example {"yourbusiness.co.ke":"YOUR_ZONE_ID"}. Use only for authorised active zones already delegated to Cloudflare. DNS edits are add-only after confirmation. No delegated access is needed for manual instructions.
- For payments start with PAYSTACK_SECRET_KEY in test mode. Set NETASH_MPESA_STK to enabled only for an M-Pesa-enabled merchant. This key is shared with Business. Confirm no outstanding invoices before switching mode. Use a separate test project where possible. Verify amount, environment and reference in the provider dashboard. Test transactions are labelled. The live key and merchant activation are separate from this release.
- Status polling runs only while the panel is open. No offline worker, payment webhook, auto-purchase or auto-renewal is configured. For a pending charge use Check payment, reconcile with the merchant dashboard and retain the reference. The client must approve the mobile prompt.
- Test using npm run build and node --test *.test.mjs tests/*.test.mjs. Provider writes are mocked in tests.

[Paystack M-Pesa](https://paystack.com/docs/v2/ke/payments/channels/mpesa) • [Vercel domain setup](https://vercel.com/docs/domains/set-up-custom-domain) • [Cloudflare DNS](https://developers.cloudflare.com/api/dns/records/methods/create/)
