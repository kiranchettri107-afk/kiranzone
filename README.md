# kiranzone

Professional Blogging, News & Advertising Platform (`PulseDesk`) built with a single-file HTML5, CSS3, and Vanilla JavaScript frontend (`index.html`), Firebase/Supabase backend adapters, automatic 12-slot advertisement engine, SEO tooling, and a locked Admin Control Panel.

## Quick Start (Vercel)

1. Import this repository (`kiranchettri/kiranzone`) into [Vercel](https://vercel.com/new).
2. Leave **Framework Preset** as **Other** and **Output Directory** empty (root directory).
3. Optional environment variables for server-rendered SEO in `api/seo-meta.js`:
   - `SITE_URL` (e.g. `https://kiranzone.vercel.app`)
   - `SUPABASE_URL` / `SUPABASE_ANON_KEY` (if using Supabase for live post meta injection)
4. Click **Deploy**.

## Admin Panel

- Open `/#admin` on your deployed site (login-only gate; no demo bypass, no forgot-password bypass).
- Initial credentials and full Firebase / Supabase / AdSense setup instructions are documented in [`DEPLOYMENT.md`](./DEPLOYMENT.md).

## Key Files

- `index.html` — Single-file Public Website + Admin Panel
- `vercel.json` — Vercel security headers (CSP), serverless SEO file bundling, and rewrites
- `api/seo-meta.js` — Serverless dynamic SEO / `sitemap.xml` / `robots.txt` handler
- `netlify.toml` — Netlify headers & rewrites equivalent
- `firebase/` — Firestore rules, Storage rules, and admin custom-claim helper
- `supabase/schema.sql` — PostgreSQL schema & RLS policies
- `DEPLOYMENT.md` — Production setup, Firebase rules, AdSense & SEO guide
