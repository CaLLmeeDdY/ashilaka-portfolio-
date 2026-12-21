# NETASH Studio hosting and checkout

## Launch first with your included link

1. Sign in at [Studio](https://netash.co.ke/admin) or the [client portal](https://netash.co.ke/client). Select your project and choose **Hosting**. Save changes before checkout.
2. The main portfolio lives at https://netash.co.ke. Client projects use https://netash.co.ke/sites/your-project. No separate Vercel account, domain purchase or DNS change is needed for the included address.
3. As a client, choose **Submit for review**. Edwin previews and approves each publication. As owner, use **Review & publish**, check the latest preview, then confirm **Publish**. This makes the approved version public even if a practice invoice is unpaid. Draft edits stay private until approved again.
4. Select **View live**. Check the page, images and contact buttons on a signed-out phone. Use **Copy** to share the URL.

## Rehearse payment without buying anything

Open your project and choose **M-Pesa** under **Manage & publish** or use the mobile shortcut. **Site payments** controls the payment options displayed on your public site. For the included NETASH link, use a saved demo project. You do not need a domain for this test.

1. In **Hosting**, open **Owner setup**. Look for **Paystack test**. This is a settings indicator. A successful test transaction verifies the integration.
2. Use a saved demonstration project with no active invoice. Select **Create KSh 100 test invoice**. Assigned editors can see this test invoice. Never replace an unresolved invoice.
3. Confirm **TEST**, KSh 100 and the project. Select **Continue to Paystack**. Use only the simulator and test details shown by Paystack. Alternatively, open **M-Pesa** in the editor and choose **Simulate M-Pesa**. Studio supplies the Paystack sandbox number automatically. A simulation may produce no physical phone prompt. Never use real payment details or give Studio a PIN.
4. Checkout returns to the same project in the same tab. Sign back in if needed. Look for **test payment**. If you see **pending** or **unconfirmed**, select **Check payment** and reconcile the reference in Paystack before trying again. A redirect alone is never proof of success.
5. After reconciliation, the owner can archive the practice invoice. This does not issue a refund. A test payment cannot publish a site, buy a name, add DNS records or trigger automatic connection.

## Owner setup when Paystack is missing

- Rotate any key previously pasted in chat. Set PAYSTACK_SECRET_KEY to the replacement test secret in the Vercel project's private environment variables. Redeploy for the changes to take effect. Never use a VITE_ prefix. This setting also affects Business. Reconcile outstanding transactions before switching credentials.
- Enable NETASH_MPESA_STK with the value enabled only if your merchant has the M-Pesa channel. If unavailable use the hosted Paystack checkout. Test the included link and checkout before switching to live keys. Do not turn on live payments without merchant activation and a confirmed invoice.
- Optional server events for custom hosting use https://netash.co.ke/api/hosting-webhook. If another endpoint already handles your business, preserve it and arrange signed event forwarding instead of replacing it. Configure PAYSTACK_WEBHOOK_SECRET if Paystack provides a separate signing secret. Otherwise the handler uses the API secret. This endpoint handles hosting only. In-panel payment checks work without a webhook.

## Later, connect a domain already owned by the client

1. Use **Add a custom domain** and enter the exact host, such as example.co.ke. Save or submit the request. For an existing domain skip the availability search. Confirm legal ownership and DNS permissions. For a new name Edwin must separately arrange registration, payment to the registrar, renewal terms and verification. Paystack pays NETASH. It does not purchase a domain from HostPinnacle.
2. In Vercel, the owner configures NETASH_VERCEL_PROJECT, NETASH_VERCEL_TOKEN and NETASH_VERCEL_TEAM for team projects. Use a scoped token for the production project. No client needs it. Optional automatic DNS requires NETASH_DNS_TOKEN with read and edit limited to authorised Cloudflare zones and NETASH_DNS_ZONES with a JSON map such as {"example.co.ke":"32-character-zone-id-here"}. Only use existing active delegated zones. Back up DNS first.
3. After approval and publication, issue a live invoice with the agreed amount and service term. Select automatic connection only after verifying ownership, spelling and the approved published site. This authorises adding that hostname and missing website DNS. Keep the domain and published revision unchanged until the setup finishes. Older invoices remain manual.
4. The client confirms the amount and pays by M-Pesa in Studio when enabled or Paystack checkout in the same tab. Approve real M-Pesa requests only on the phone after checking the amount and merchant. Keep the reference.
5. The server rechecks the reference, currency, live mode and exact amount. A signed payment event can start setup even after the tab closes. Hosting also retries during an open session for about ten minutes. Reopen Hosting for later checks. Changing the payment secret during setup invalidates outstanding automatic permissions. Reconcile manually if this happens.
6. Vercel must verify ownership and website DNS before Studio adds the route. In authorised Cloudflare zones Studio can add a missing A or CNAME. Conflicting records, TXT verification, nameserver changes or unsupported providers require owner action. Open **Connect through Vercel** in Hosting and follow its exact records. Preserve MX and mail authentication records. Avoid collecting a second payment.
7. Confirm the HTTPS link and a nested page in a private browser. Mapping does not prove certificate readiness. Configure www separately if needed. Disconnect removes Studio routing only. Resolve or archive active automatic orders before disconnecting.

## Operator checks

Existing Supabase migration order is studio-hosting.sql then studio-auto-hosting.sql. The existing NETASH database already has both. Deploy the server and frontend together. Run npm run build and node --test *.test.mjs tests/*.test.mjs. Provider tests use simulations.

[Paystack M-Pesa](https://paystack.com/docs/v2/ke/payments/channels/mpesa) · [Payment events](https://paystack.com/docs/payments/webhooks/) · [Vercel domains](https://vercel.com/docs/domains/set-up-custom-domain) · [HostPinnacle registration](https://www.hostpinnacle.co.ke/clients/cart.php?a=add&domain=register)
