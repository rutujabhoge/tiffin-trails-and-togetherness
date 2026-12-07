# TiffinHub migration roadmap

- [x] Inspect the archive safely and record migration capabilities.
- [x] Connect Lovable Cloud for the new app data and sign-in.
- [x] Rebuild the public storefront, menu, plans, checkout, tracking, customer portal, donations, and TiffinBot.
- [x] Recreate the kitchen dashboard, order dispatch, menu editor, subscribers, and donation management.
- [x] Add Cloud tables, seed the source-defined catalog and demo fixtures, and enforce admin-only access.
- [x] Verify the preview build, customer order/track flow, staff menu/order updates, customer portal, meal-sharing pages, TiffinBot, and mobile layout; remove temporary test records.
- [x] Confirm the donation-integrated experience: subscription meal transfers, direct sponsorship, partner listings, and kitchen delivery tracking; verify a sponsorship saves and reads back in Lovable Cloud.
- [ ] After preview, import existing SQLite records from sanitized CSV/JSON exports; blocked until the user supplies them.
- [x] Add rutujabhoge@gmail.com to the kitchen sign-in allowlist.
- [ ] Complete first verified sign-in with rutujabhoge@gmail.com and confirm kitchen access.
- [ ] Confirm whether a production URL exists before cutover; none was found in the archive.
- [ ] Add customer-facing interactive UPI QR/reference flow alongside cash on delivery; awaiting the owner's UPI ID for live QR details.
- [ ] Import existing records from a sanitized CSV/JSON export; no export is attached yet.
- [ ] Publish the Lovable site and confirm the production URL; the project is currently unpublished.
- [ ] Prepare a separate downloadable Flask/MySQL source project; preserve the Lovable preview unchanged and exclude unfiltered database records and secrets.
