# Fresh Basket — GitHub Pages website

A mobile-friendly vegetable storefront with product search/categories, cart, checkout request, Supabase product loading, COD/UPI-manual order requests, and return requests.

## Files
- `index.html` — website structure
- `styles.css` — responsive design
- `app.js` — catalogue, cart, checkout and return logic
- `config.js` — Supabase project URL and publishable browser key
- `supabase_setup.sql` — secure guest-order and return RPC setup for the existing `products` table

## Supabase setup (important)
1. Open your Supabase project → SQL Editor.
2. Your existing `public.products` table must have: `id`, `name`, `description`, `category`, `price_paise`, `unit`, `emoji`, `in_stock`.
3. If you have not run your original `schema.sql`, run that first. Then run `supabase_setup.sql` from this folder.
4. In Supabase → Project Settings → API, confirm the project URL and publishable key match `config.js`. Only a publishable/anon key belongs in browser code. Never paste a `service_role` or secret key here.
5. Add/update real vegetable prices in Supabase. Prices are stored in paise: ₹30 = `3000`.

## Test locally
Open `index.html` in a browser. For best results use a simple local web server or GitHub Pages. If Supabase is not configured or has no products, sample products appear with a warning; sample products cannot be ordered.

## Upload to GitHub Pages
1. Create a GitHub repository (for example `fresh-basket`).
2. Upload all six files from this folder to the repository root (not inside another nested folder).
3. Open repository Settings → Pages.
4. Choose Deploy from a branch → `main` → `/ (root)` → Save.
5. Wait for the Pages URL to appear.

## Payment and admin safety
- COD is a customer order request; the store must confirm availability, delivery fee and order acceptance.
- UPI is marked as a manual-payment request only. This package does not process or verify payments and does not contain a UPI ID or QR code. Configure payment details only after confirming them with the responsible account holder; never claim an order is paid based only on a screenshot.
- There is no admin dashboard in this package. Do not expose private admin credentials or a Supabase service-role key in frontend files.
- Before accepting real customers, have a responsible adult/store owner review payment, privacy, delivery and return policies.
