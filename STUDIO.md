# NETASH Studio

Open /admin on the production site. Use your existing NETASH Field Beta email and password. Only an account explicitly added to studio_access may edit. Never share your account or add clients to this table. Every editor has access to the whole site collection. Use a trusted device, save regularly and sign out afterwards. A refresh ends the in-memory editor session.

## Build a practice site

1. Choose **+ Client site**, give it a new address like **my-first-hotel**, choose **Hotel**, tick **Start with sample content (demo)** and click **Create draft**. Other starters include a network installation company, a restaurant, a designer portfolio, a shop and a marketing agency.
2. Change the name in Profile or double-click the name in the canvas. The sample illustration disappears when you add a cover photo. Try a colour set in Appearance and use Blocks to change room prices.
3. Use **Media** to store pictures in the current browser on a trusted device. Choose **Library** in an image field to reuse a photo. Crop uploaded pictures and use Undo to revert. Browser data can be cleared. Keep your originals. A picture placed in a saved site is part of that site and counts toward the size limit.
4. Auto ✓ saves private drafts after about five seconds without editing. Wait for **Autosaved privately** or click **Save draft** before closing. Autosave pauses after errors or when reviewing a restored version. Re-enable it from the toolbar. If another tab saved first, export your draft under History before reloading.
5. Preview and follow the sample page links. A demo lets visitors test a basket without sending an order. It strips standard contact fields, social links, ordering and payment destinations from the public copy. Review the actual text, images and video for personal details. **Publish is public even for demos.** Leave it as a private draft to practise.
6. For a real business turn off Demo mode under Profile and complete Contact, Payments and seller details before publishing. To reuse an existing client layout choose **+ Client site** and **Duplicate current site as a demo**. This copies visible content, dropping hidden or empty blocks, link blocks and contact destinations. Review the copy before sharing it.

## First change

Select netash, edit Profile, then Preview. Return with Edit draft. Save draft keeps the change private. Publish updates the selected site and all its pages. New publications omit hidden blocks and fields mapped to hidden portfolio sections. Previously published records are unchanged until republished. Keep confidential data out of published content. Refresh the public URL in another window to check it. History keeps the last 15 published copies per site. Restore into the editor, preview, then publish. Export draft downloads JSON including any embedded pictures. Upload images for owned material only. Keep the document below 2.35 MB. Large images can be linked using HTTPS.

## Client projects

Choose + Client site and enter a unique lowercase slug such as lake-hotel. Choose a starter, replace all sample text, enter a contact email, save, preview and publish. The URL is /sites/lake-hotel on the active host. Client sites share a visual editor and reusable sections. Only the owner manages them. Unpublish removes a live client page. Removing the root publication restores the bundled portfolio. Search fields update the browser after page load. Static social metadata is still set in index.html. Custom domains, client logins, billing and subscription enforcement are separate work.

## Maintenance

Use npm ci, npm run dev, npm run build and npm run preview. Vercel rewrites are in vercel.json. Keep the GitHub release and existing Flutter project separate. Edit the APK URL, version, button, checksum and notes together. The root falls back to the bundled original when the backend cannot be reached. Do not rely on hiding an outdated download to revoke it. Remove an unsafe asset at its source.

The schema in studio.sql is a one-time reference for a fresh database only. Production is already provisioned. Back up all studio tables privately. Use a verified Auth user UUID to provision an operator via a trusted database console. No service keys belong in the frontend. src/store.js contains the public endpoint and publishable client key. RLS protects drafts and writes. Use separate projects or tenant-specific policies before delegating client editing.

Before commercial use check Vercel plan eligibility, client ownership, hosting budget, content rights and privacy obligations. No paid service is activated by this code.

## Visual editor

Save any older drafts before refreshing Studio. Use Profile for name and cover, Appearance for the hero layout, colour set, fonts, spacing and corners. The Matrix and hardware controls apply to the main NETASH portfolio. The preview on the right (above the controls on a phone) follows your changes. Choose Fit, Desktop, Tablet or Phone. Double-click outlined text to edit it. Press Enter to apply or Escape to cancel. Double-click section backgrounds to open their controls. External links are disabled in this view. Use Preview to inspect the full page. Undo and Redo are in-memory and reset on a site switch or refresh. Save draft before leaving.

Use Blocks to add photos, catalogues, menus, rooms, feature cards, FAQs, videos, testimonials and links. Click the section row to edit it. Expand each item to fill the fields. Move blocks by dragging their names or use arrows. Reorder and duplicate items with the buttons. Keep sensitive information out of site content, even in hidden sections. Do not include secrets or personal customer records. A blank section with no items is omitted on publication.

For a separate page, enter a short lowercase Page address such as shop. Sections with that address share a page. Add a menu label. On NETASH the result is /pages/shop. On a client site named lake-hotel it is /sites/lake-hotel/shop. Blank addresses stay on the home page. Select Home or the page name above the preview. The separate pages share the site's contact details. Save and publish apply to all pages of the selected site together.

Gallery accepts multiple JPEG, PNG or WebP pictures. Use short captions. Photos are compressed in your browser and count towards 2.35 MB for the entire site. For larger collections use stable HTTPS image URLs. Video expects a direct HTTPS MP4, not a streaming platform's watch page.

### Example client workflow

1. Choose + Client site, pick a unique slug and choose Hotel, Marketing, Business, Portfolio, Restaurant or Marketplace. Complete the profile and contact email. Templates use the same building blocks with different starting settings.
2. In Blocks, add an item to the starter section. For rooms use a price per night and your booking URL. For a shop, give each product a KES price, image and seller name. Enter the seller's phone number or set the default WhatsApp link under Contact to https://wa.me/ followed by the international digits.
3. Under Payments add a business phone, street address, hours and HTTPS map link. PayBill and Till are manual instructions. Confirm the merchant number, public reference and recipient before publishing. For independent sellers leave a shared payment destination off unless the same merchant handles every order.
4. Check phone layout, save a draft, then publish only with the business owner's approval. In another browser inspect the menu and test a basket. The basket groups orders by WhatsApp destination. The visitor must send the message. It does not reserve stock, collect money, store orders or settle funds.
5. If a live version has a problem, open History, restore a previous version, inspect and publish again.

### Daraja developer test

Only the Studio operator can run the sandbox connection check. In Vercel's private server environment settings supply DARAJA_SANDBOX_KEY and DARAJA_SANDBOX_SECRET from your own Safaricom sandbox application. For simulation also set DARAJA_SANDBOX_SHORTCODE, DARAJA_SANDBOX_PASSKEY, DARAJA_SANDBOX_PHONE (Safaricom test number, 2547xxxxxxxx) and DARAJA_SANDBOX_CALLBACK (your HTTPS simulator receiver). Redeploy after setting values. Never use VITE_ for secrets. No credentials belong in the site, GitHub, or chat.

Check sandbox requests a sandbox token. Simulate KSh 1 sends a fixed test request to Safaricom's sandbox only. A successful initiation does not confirm settlement. No live checkout, callback receiver, automatic reconciliation, subscription billing or seller accounts are enabled. Use node sandbox.test.mjs to test the server handler with mocked responses.
