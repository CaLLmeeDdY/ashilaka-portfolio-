# NETASH Studio

Open [NETASH Studio](https://netash.co.ke/admin). Edwin Ashilaka is the sole super admin. Only the owner creates sites, assigns access, maps domains and publishes. Invited draft editors can edit their assigned sites. Client accounts are invitation-only. Never share your credentials or add clients to studio_access.

## Restore the portfolio

Choose netash → Appearance → Reset original style and layout. This preserves the text and pictures. Undo and Redo work in the current session. History → Load original replaces all content. History also holds the last 15 publications. Restore a version into the draft, review and publish to make it live.

## Client editing and publishing

New invitations default to Draft editor. To upgrade an existing reviewer choose Clients → Allow editing. The client should sign in again. Editors see all current draft fields and project photos, including hidden sections. Check these before granting access. Use Make review-only to stop further draft access. Private links remain review-only.

The editor saves and chooses Submit for review. The owner opens Profile → Refresh queue → Load latest. A later edit can differ from the submission. Ask the client to resubmit if necessary. Check all pages, phone layout, contact and payment details. Select Preview → Approve preview → Publish and confirm. If another editor saved first, reload the draft and review again.

## Hosting

The included site URL works after publication. Under Hosting enter a preferred hostname in the draft. Only the owner can map a domain. Confirm ownership, add it to the production project in Vercel Settings → Domains and use the exact DNS records shown there. Verify HTTPS and choose Map domain. Map www separately or redirect it. Disconnect removes routing only. Domain registration, provider billing and DNS changes happen outside Studio. Optional NETASH invoices and verified domain setup are described below.

## Create a project and invite a client

1. Choose **+ New project**. Enter a project name and short address, select a template and create the draft. Save your work. If the site already exists select it from the site picker. The root portfolio stays private to the owner for editing.
2. Open **Clients**. Check the project name, enter the client's name and email and choose **Create client & send invite**. This saves a private review copy for all assigned reviewers of that project. Check the content before sharing it. The public website remains unchanged.
3. New clients open the invitation to set their password. Existing verified NETASH account holders may use their existing sign-in. Registration at the Studio login is disabled. A separate NETASH account alone grants no Studio privileges.
4. An accepted email request does not confirm delivery. If an email is missing, check the address, spam folder, Supabase Auth logs, SMTP sender settings and rate limits. Use **New private link** and **Open email draft** to send from your own email. Anyone with that link can see the shared preview and comment for seven days. Keep it private. Generating a new link invalidates its predecessor. **Disable link** leaves account access intact. **Revoke** removes both.
5. Reviewers choose **Request changes** and type a message. Open the project’s **Clients** panel and click **Refresh requests**. Mark completed requests done or reopen them. A request from a link identifies its assigned reviewer, not the identity of the person holding the link. Confirm sensitive changes independently.
6. Use **Update private preview** to share changes, up to 11.5 MB per review including photos. Autosave does not change the review. **Publish** is a separate public action. Reviewers cannot see working drafts, history or the media library.

## Cloud photos

Use **Media → Site cloud** to upload images, then **Library → Use photo** at any image field. The cloud is shared with assigned editors. Only the owner can remove unused files. Photos placed via image fields or galleries are also uploaded on save. Existing embedded WebP pictures move to the cloud as you save each draft. Your public site changes only on publication. The owner's earlier browser library remains available under **This browser**. Pick a local photo and save it to add it to a site.

The private Supabase bucket accepts compressed WebP up to 1.5 MB each. Originals stay on your device. Pages store short references. Published photos are visible to everyone. Drafts, live pages and the 15 retained versions prevent deletion of referenced files. Keep original photos and monitor project storage and traffic. No automatic backup of original files is provided.

## Build a practice site

1. Choose **+ New project**, give it a new address like **my-first-hotel**, choose **Hotel**, tick **Start with sample content (demo)** and click **Create draft**. Other starters include a network installation company, a restaurant, a designer portfolio, a shop and a marketing agency.
2. Change the name in Profile or double-click the name in the canvas. The sample illustration disappears when you add a cover photo. Try a colour set in Appearance and use Blocks to change room prices.
3. Open **Media** to upload site photos. Use **Library** to select one from a picture field. Crop the image and use Undo to revert.
4. Auto ✓ saves private drafts after about five seconds without editing. Wait for **Autosaved privately** or click **Save draft** before closing. Autosave pauses after errors or when reviewing a restored version. Re-enable it from the toolbar. If another tab saved first, export your draft under History before reloading.
5. Preview and follow the sample page links. A demo lets visitors test a basket without sending an order. It strips standard contact fields, social links, ordering and payment destinations from the public copy. Review the actual text, images and video for personal details. **Publish is public even for demos.** Leave it as a private draft to practise.
6. For a real business turn off Demo mode under Profile and complete Contact, Payments and seller details before publishing. To reuse an existing client layout choose **+ New project** and **Duplicate current site as a demo**. This copies visible content, dropping hidden or empty blocks, link blocks and contact destinations. Review the copy before sharing it.

## First change

Select netash, edit Profile, then Preview. Return with Edit draft. Save draft keeps the change private. Publish updates the selected site and all its pages. New publications omit hidden blocks and fields mapped to hidden portfolio sections. Previously published records are unchanged until republished. Keep confidential data out of published content. Refresh the public URL in another window to check it. History keeps the last 15 published copies per site. Restore into the editor, preview, then publish. Export draft downloads JSON including any embedded pictures. Upload images for owned material only. Keep the document below 2.35 MB. Large images can be linked using HTTPS.

## Client projects

Choose + New project and enter a unique lowercase slug such as lake-hotel. Choose a starter, replace all sample text, enter a contact email, save, preview and publish. The URL is /sites/lake-hotel on the active host. Client sites share a visual editor and reusable sections. The owner assigns reviewers per site. Unpublish removes a live client page. Removing the root publication restores the bundled portfolio. Search fields update the browser after page load. Static social metadata is still set in index.html. Domain purchases, billing and subscription enforcement are separate work.

## Maintenance

Use npm ci, npm run dev, npm run build and npm run preview. Vercel rewrites are in vercel.json. Keep the GitHub release and existing Flutter project separate. Edit the APK URL, version, button, checksum and notes together. The root falls back to the bundled original when the backend cannot be reached. Do not rely on hiding an outdated download to revoke it. Remove an unsafe asset at its source.

The schema in studio.sql is a one-time reference for a fresh database only. Production is already provisioned. Back up all studio tables privately. Use a verified Auth user UUID to provision an operator via a trusted database console. No service keys belong in the frontend. src/store.js contains the public endpoint and publishable client key. RLS protects drafts and writes. For a fresh project apply studio-clients.sql after studio.sql, then studio-history.sql, studio-review.sql and studio-approval.sql in order. Production is already migrated. Deploy the studio-invite Supabase Edge Function with its server-only service key and owner verification. Configure SMTP for external recipients and allow the exact /admin return URL. Back up the studio-photos bucket separately.

Before commercial use check Vercel plan eligibility, client ownership, hosting budget, content rights and privacy obligations. No paid service is activated by this code.

## Visual editor

Save any older drafts before refreshing Studio. Use Profile for name and cover, Appearance for the hero layout, colour set, fonts, spacing and corners. The Matrix and hardware controls apply to the main NETASH portfolio. The preview on the right (above the controls on a phone) follows your changes. Choose Fit, Desktop, Tablet or Phone. Double-click outlined text to edit it. Press Enter to apply or Escape to cancel. Double-click section backgrounds to open their controls. External links are disabled in this view. Use Preview to inspect the full page. Undo and Redo are in-memory and reset on a site switch or refresh. Save draft before leaving.

Use Blocks to add photos, catalogues, menus, rooms, feature cards, FAQs, videos, testimonials and links. Click the section row to edit it. Expand each item to fill the fields. Move blocks by dragging their names or use arrows. Reorder and duplicate items with the buttons. Keep sensitive information out of site content, even in hidden sections. Do not include secrets or personal customer records. A blank section with no items is omitted on publication.

For a separate page, enter a short lowercase Page address such as shop. Sections with that address share a page. Add a menu label. On NETASH the result is /pages/shop. On a client site named lake-hotel it is /sites/lake-hotel/shop. Blank addresses stay on the home page. Select Home or the page name above the preview. The separate pages share the site's contact details. Save and publish apply to all pages of the selected site together.

Gallery accepts multiple JPEG, PNG or WebP pictures. Use short captions. Uploaded pictures are compressed in your browser. The 2.35 MB site document limit applies after replacing uploaded WebP files with cloud references. For larger collections use stable HTTPS image URLs. Video expects a direct HTTPS MP4, not a streaming platform's watch page.

### Example client workflow

1. Choose + New project, pick a unique slug and choose Hotel, Marketing, Business, Portfolio, Restaurant or Marketplace. Complete the profile and contact email. Templates use the same building blocks with different starting settings.
2. In Blocks, add an item to the starter section. For rooms use a price per night and your booking URL. For a shop, give each product a KES price, image and seller name. Enter the seller's phone number or set the default WhatsApp link under Contact to https://wa.me/ followed by the international digits.
3. Under Payments add a business phone, street address, hours and HTTPS map link. PayBill and Till are manual instructions. Confirm the merchant number, public reference and recipient before publishing. For independent sellers leave a shared payment destination off unless the same merchant handles every order.
4. Check phone layout, save a draft, then publish only with the business owner's approval. In another browser inspect the menu and test a basket. The basket groups orders by WhatsApp destination. The visitor must send the message. It does not reserve stock, collect money, store orders or settle funds.
5. If a live version has a problem, open History, restore a previous version, inspect and publish again.

### Daraja developer test

Only the Studio operator can run the sandbox connection check. In Vercel's private server environment settings supply DARAJA_SANDBOX_KEY and DARAJA_SANDBOX_SECRET from your own Safaricom sandbox application. For simulation also set DARAJA_SANDBOX_SHORTCODE, DARAJA_SANDBOX_PASSKEY, DARAJA_SANDBOX_PHONE (Safaricom test number, 2547xxxxxxxx) and DARAJA_SANDBOX_CALLBACK (your HTTPS simulator receiver). Redeploy after setting values. Never use VITE_ for secrets. No credentials belong in the site, GitHub, or chat.

Check sandbox requests a sandbox token. Simulate KSh 1 sends a fixed test request to Safaricom's sandbox only. A successful initiation does not confirm settlement. No live checkout, callback receiver, automatic reconciliation, subscription billing or seller accounts are enabled. Use node sandbox.test.mjs to test the server handler with mocked responses.

## Template gallery

Open **Templates**. Search the 15 designs by trade, business or town. Orbit Fibre, Patch & Port, Zuri.dev, Jua Works and Loop Room have artwork you can drag to rotate. Pause the rotation beside the picture or turn off **Interactive artwork and motion** under Appearance. Use the photo arrows to see images from visible sections on the home page.

An owner picks a template, changes the name and chooses a unique address. **Create private draft** opens a separate project in demo mode. An assigned editor can instead choose **Try in my draft**. This replaces the current draft with sample content after confirmation and pauses autosave. Use Undo before saving to cancel. Only an owner can create projects or publish.

### Five-minute acceptance test

1. Choose **Maji Bay**, change the name to **Watamu Test** and choose an unused address. Create a private draft. Keep Demo mode on. Use fictional content.
2. Tap the name directly on the canvas and type. Press Enter to apply or Escape to cancel. On a phone tap outside the text to apply. Try a whole-number rate in a room card.
3. Drop a JPEG, PNG or WebP onto the cover or a card. On a phone use **Photo**. Try the arrows in the cover to browse the images. External sample photos come from Unsplash. Replace them before delivering a client site.
4. Drag a section handle onto another section on the same page. Drag a card within its section. On mobile use the earlier and later arrows. The plus sign duplicates and the cross removes. Try Undo and Redo. Use **Blocks** for new section types, pages and links.
5. Change the background in Appearance. Check Phone and Desktop. Save the draft, reload Studio and reopen it. Confirm the name, rate, picture, colours and card order survived.
6. Select Preview and check the gallery, prices and contact section. A client chooses Submit for review. The owner checks the latest draft and chooses Approve preview. Publish only if the test can be public. Copy the site link from Open public page and test it in another browser. Use History → Unpublish to take a test site offline.

A demo disables ordering and contact controls but still exposes published text and photos. For client delivery, turn off Demo mode, verify seller numbers, pricing and contact links, then review again. These templates do not automatically process payments or confirm bookings.

## Clone Mode

1. Sign in and choose **Clone Mode** beside Templates. For a safe first test click **Try Kipepeo House**, confirm permission for this sample and choose **Preview import**.
2. For your own page, paste a public HTTPS URL. A published netash.co.ke/sites/ address copies the public Studio layout and pages. The main portfolio becomes a simplified portfolio starter. Other public sites are converted one HTML page at a time. For a public GitHub repository use the repository URL with a root index.html or the link to an HTML file on a simple branch. The importer reads HTML without installing or running the repository.
3. **Preserve layout** is the default. Compare the preview with **Open original page**. The page keeps its readable structure and references to public stylesheets, fonts and photos. Missing files, sites that block external requests and layouts that depend on scripts can look different. For a dynamic page, copy its visible content into **Paste page**, paste the rendered HTML, or upload a saved HTML file. Include the original URL for relative images. Use only public material you are allowed to reuse. Never include credentials, private pages or customer data.
4. Choose **Create private clone** with a fresh address. Client editors can only try a clone in an assigned project. That replaces the draft in memory and pauses autosave. Undo before saving to cancel.
   - Click text or a photo to edit it in **Profile**. Double-click simple text to type directly. Press Enter to apply or Esc to cancel. Use **Select surrounding area** to change the container background. Drop a picture on the canvas, or use the image picker. Check the Desktop and Phone views. Save the draft.
   - Preserved pages are visual demos. Scripts, working links, account access, forms and checkout are excluded. For standard Studio sections and contact features, select **Studio blocks** before importing. Existing Studio sites and the Savanna Fibre layout use their own editors.
   - The HTML limit is 1.5 MB. Large pages may exceed the draft limit. Copy a smaller section if needed. Studio blocks reads up to 450 supported elements, 25 sections and 30 items per section.
5. Client editors submit for review. The owner previews, approves and publishes. Hosting shows the included public link when a publication exists. Use Refresh status or Copy live link. A published version can be older than the current draft.

## Optional hosting automation

The included address needs no new purchase. Studio never charges for the provider's own bill or buys domains. These optional integrations use server-side Vercel environment variables on the production project. Keep keys out of public settings, GitHub and chat. Redeploy after configuration.

- **One-time NETASH hosting invoices**. Configure a Kenyan Paystack account, use a test key first in PAYSTACK_SECRET_KEY and set NETASH_HOSTING_INVOICES to a JSON object. Example for a fictional test project only
```json
{"watamu-test":{"id":"example-2026-01","kes":100,"label":"Test hosting invoice"}}
```
- Use an agreed service description, positive whole KSh amount and a fresh 8–40 character invoice ID of letters, digits and hyphens. Keep the configuration until settlement. Hosting displays the offer to the owner and editors of that project. The payer explicitly opens Paystack in another tab. Return to Studio and refresh status. Studio checks the reference, amount, currency, environment and transaction status with Paystack. Test transactions are labelled separately. If an attempt remains pending, reconcile with the provider before issuing a new invoice ID. There is no automatic renewal or automatic publishing on payment. Keep your own invoice records.
- **Vercel**. Set NETASH_VERCEL_TOKEN and NETASH_VERCEL_PROJECT to the production project's scoped token and project ID. Add NETASH_VERCEL_TEAM if required. After publication, the owner can enter the client's hostname and choose **Connect through Vercel**. Studio adds it to the project if needed and maps it only when Vercel reports verified ownership. If verification is pending, complete Vercel's ownership challenge, then repeat. Confirm DNS, HTTPS and email records separately. Manual mapping remains available.

## Client portal and dashboard

- **Owner** · [Studio](https://netash.co.ke/admin) opens Studio overview. Search for a project, open Clients and choose Draft editor or Review only. Use Copy client sign-in link for returning clients. New clients must receive an account invitation first.
- **Client** · [Client portal](https://netash.co.ke/client) opens My websites after sign-in. Use the invited email and your own password. Use Forgot password if needed. Editors choose Edit site, Hosting or Clone Mode. Reviewers can open shared previews and request changes. A private preview link alone gives no editing rights. The signed-in account determines access even if somebody visits the other sign-in address.
- **Dashboard style** · Choose Ocean, Plum or Daylight in the header. The preference is saved in this browser separately for client and owner views. It leaves public site colours alone.
- **Import troubleshooting** · Copy the full working website URL directly from the address bar. If a hostname has no public IPv4 address, check its spelling. Use Open original page to compare against the reconstructed draft. If a website renders with JavaScript, copy the visible content from the loaded page into Paste page, keeping its original URL for image resolution. You can also upload rendered HTML. Review pricing, images and text before saving. Only clone content you own or have permission to use.
