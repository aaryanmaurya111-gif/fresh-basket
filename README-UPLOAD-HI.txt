FRESH BASKET — UPDATED WEBSITE FILES

Files included:
- index.html
- app.js (updated: copyable Order ID + reminder to keep Order ID safe)
- styles.css
- config.js (the existing browser-side Supabase URL and publishable key from the supplied project ZIP)

UPLOAD INSTRUCTIONS:
1. Open your GitHub repository: aaryanmaurya111-gif/fresh-basket
2. Open the main branch and upload/replace these four files in the repository root.
3. Keep the file names exactly the same: index.html, app.js, styles.css, config.js.
4. Commit the changes.
5. Open the GitHub Pages website and refresh it.

IMPORTANT:
- Do not share passwords, private keys, or service_role keys.
- config.js must contain only the Supabase publishable/anon key, never a service_role/secret key.
- This package preserves the supplied Supabase configuration. Do not replace it with a different project's credentials.
- The site currently submits COD orders only. The UPI option is not an automatic payment integration and is blocked in app.js; do not tell customers that online payment is verified.
- This package does not create or change Supabase tables/functions or configure Google sign-in.
- Before accepting real customer orders, test with a parent/guardian and verify that the Supabase place_cod_order function returns an order_id.
