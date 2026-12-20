# NETASH Business · owner guide

Open https://netash.co.ke/admin and choose Business. Clients only see their own workspace. Record totals are separated by currency. Sample prices are editable and are not public offers.

1. Choose New quote. Select an existing contact or enter a lead manually. The contact selector copies details into a separate business record. It never grants access. Check the project, phone and email before saving. Choose Enquiry if the proposal is not ready.
2. Review the scope, terms, amount and deposit. Save and use Document to copy, print to PDF or prepare an email or WhatsApp draft. Confirm the recipient and press Send yourself. Changing the currency clears the price. No FX conversion is performed.
3. When accepted, convert the quote to an invoice. Check its due date. A single record moves through these stages. Print the original quote first if you need an immutable copy. Use Reuse as new quote to prepare a fresh month of care. No recurring debit is scheduled.
4. Record only payments actually received. Enter each amount and a unique bank, cash or M-Pesa reference. Review before confirming. The app updates the balance, displays a receipt on full payment and closes the reminder. It does not read M-Pesa messages. No automatic refunds, accounting filings or tax integrations. Keep original payment proof separately.
5. For online checkout the server needs PAYSTACK_SECRET_KEY in the Vercel environment. Only KES invoices with email are eligible. Start in test mode with synthetic details. Test results never count as revenue. A live link requests the entire outstanding balance, including any adjustments for earlier deposits. Only create it with the customer's permission. Verify payment checks provider reference, domain, currency, amount, success and email. It checks while an open live invoice is visible every 45 seconds or on demand. There is no background webhook. Never collect twice. Pending live links lock manual recording. If abandoned, reconcile with the provider before arranging a different payment. Never send test links to customers.
6. Check Due each morning. Edit the follow-up date, choose In 3 days or import the calendar file. Updating Studio does not update a previously imported event. Follow-up draft prepares a message. Sending or copying does not automatically change the status.
7. Marketing prepares editable offers. Copy and post them yourself after checking contact details and claims. No bulk sending.
8. Export private records periodically. Protect the JSON as customer data. No automatic import or migration from the standalone quotes tool. If a save conflicts, reopen the latest record and check receipts before re-entering a payment.

## Profiles and visuals

My profile saves personal details and a cropped avatar to the current account. The separate Profile editor in a website changes site content. Sign-in animations and colour themes are device preferences. Dashboard animation is account-specific. Still and system reduced motion stop animation. Users cannot run custom scripts or change roles through profile fields.

## Engineering

The additive SQL migration studio-business.sql sets the owner policy for studio_business and self-only access for studio_profiles. Keep grants separate from website roles. No admin key is needed by the browser. Check with npm run build and node --test *.test.mjs tests/*.test.mjs. Use a test provider account and test records for checkout validation before production use.
