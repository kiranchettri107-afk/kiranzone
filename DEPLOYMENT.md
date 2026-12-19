# PulseDesk Publishing Platform — Operations & Deployment Guide

## Delivered Architecture
- **`index.html`**: Complete single-file HTML5 + CSS3 + Vanilla JavaScript frontend containing both the **Public User Website** and the **17-module Admin Control Panel**.
- **`robots.txt`**, **`sitemap.xml`**, **`rss.xml`**: Deployable search-engine and syndication files (also dynamically downloadable from **Admin → SEO Manager**).
- **`api/seo-meta.js`**, **`vercel.json`**, **`netlify.toml`**: Production edge/serverless SEO meta-tag rendering, clean URL rewrites, and security/CSP headers.
- **`firebase/firestore.rules` & `firebase/storage.rules`**: Role-based Cloud Firestore and Firebase Storage security rules.
- **`supabase/schema.sql`**: Complete PostgreSQL schema and Row-Level Security (RLS) policies for all 9 tables.

---

## 1. How to Run Locally on PC and Android
### On PC (Windows / macOS / Linux)
- **Quick local preview**: Serve the folder using any static web server so browser storage, routing, and security APIs behave normally:
  ```powershell
  npx serve .
  # or with Python:
  python -m http.server 8080
  ```
  Then open `http://localhost:8080`.
- You can also open `index.html` directly in Chrome/Edge/Firefox for offline testing.

### On Android (and iOS)
1. **Local LAN Testing**: Start `python -m http.server 8080` or `npx serve .` on your PC, connect your Android phone to the same Wi-Fi network, and open `http://<YOUR_PC_LAN_IP>:8080` in Chrome for Android.
2. **Production Mobile Access**: Deploy to Vercel or Netlify (see Section 7 below) and open your HTTPS domain on Android Chrome or Safari. You can tap **Add to Home screen** for an app-like experience using the responsive mobile bottom navigation bar.

---

## 2. How to Access the Admin Panel
- Click **Admin** in the top-right header bar (desktop), **Admin Control Panel** in the footer, or **Sections → Admin Control Panel** on mobile, or navigate directly to `#admin`.
- Sign in using a **Firebase** (or **Supabase**) account that has `admin` or `editor` privileges (`admin: true` custom claim or `users/{uid}.role = "admin"` in Firestore). Demo mode has been removed.

---

## 3. How to Create, Schedule, and Publish Posts
1. Go to **Admin → 2. Create New Post** (`#admin/editor`).
2. Enter the **Post Title** (the **SEO Slug** auto-generates cleanly unless manually edited).
3. Add a **Short Description / Introduction** and compose the body using the rich toolbar (**Bold, Italic, H2, H3, Lists, Blockquotes, Links, Inline Images + Captions, Tables**) or switch to **HTML Mode**.
4. Set **Category**, **Tags**, **Author**, **Publication Date**, **Featured Image** (URL, file upload, or Media Library), and **Alt Text / Caption**.
5. Fill out **Meta Title**, **Meta Description**, **Focus Keyword**, **Canonical URL**, and **Open Graph** fields while watching the live SEO audit.
6. Click **Preview** to inspect the article with automatic ad placements, **Save Draft** to store privately, **Schedule** for a future date, or **Publish** to make it live immediately.

---

## 4. How to Configure Automatic Advertisements
1. Open **Admin → 9. Advertisement Manager**.
2. Toggle the **Master Advertisement Switch** ON/OFF.
3. Configure global rules:
   - **Maximum placements per article** (prevents excessive ad density).
   - **Minimum article word count** (skips in-article ads on short posts).
   - **Minimum paragraph interval** (spaces ads cleanly between completed paragraphs).
4. Enable/disable any of the **12 Placements** (`header`, `homepage`, `before_article`, `after_intro`, `after_first_section`, `after_30`, `after_60`, `after_85`, `after_article`, `related_articles`, `sidebar`, `footer`), set **Desktop / Mobile** visibility, customize labels (`Advertisement`, `Sponsored`), and paste your authorized ad-unit code.
5. Per-category ad exclusions can be toggled in **Admin → 4. Categories**, and individual articles can opt out via **Exclude Automatic Ads** in the Post Editor.
6. Use the **Interactive Ad Placement Preview Tool** to verify desktop and mobile layouts before going live.

---

## 5. How to Connect Google AdSense (or Google Ad Manager)
1. Get your site approved in Google AdSense and copy your Publisher ID (`ca-pub-xxxxxxxxxxxxxxxx`) and responsive `<ins class="adsbygoogle" ...>` unit snippets.
2. In **Admin → 9. Advertisement Manager**, choose **Google AdSense**, enter your **Publisher / Client ID**, and paste each `<ins>` snippet into the desired placements using **Edit Code**.
3. Save configuration. `index.html` automatically loads the official `pagead2.googlesyndication.com/pagead/js/adsbygoogle.js` script and activates rendered `<ins>` slots without fake impressions, auto-clicks, or forced refreshes.
4. For **Advertisement Reporting** (Impressions, Clicks, CTR, Estimated vs. Finalized Earnings, RPM, Fill Rate), deploy a server-side proxy calling the AdSense Management API with OAuth credentials stored securely on your server, and paste that proxy's HTTPS URL into **Reporting Endpoint URL**. Never place AdSense OAuth secrets in `index.html`.

---

## 6. How to Connect Firebase or Supabase (and Cloudinary)
### Option A: Firebase (`home-data-saver` Preconfigured)
1. In the [Firebase Console](https://console.firebase.google.com/) for project **`home-data-saver`**, enable **Authentication (Email/Password and/or Google)**, **Cloud Firestore**, and **Firebase Storage**.
2. Deploy `firebase/firestore.rules` and `firebase/storage.rules` (using `firebase deploy --only firestore:rules,storage`).
3. **Create your Admin Login ID & Password**:
   - Open `http://localhost:8080/#admin` and switch to the **Create Login ID & Password** tab to register your email + password directly in Firebase Authentication, then copy the displayed **User UID** and either:
     - Set `{ "role": "admin" }` on `users/<USER_UID>` in Firestore Console, **or**
     - Run `node firebase/set-admin-claim.mjs <USER_UID>` (or `node firebase/set-admin-claim.mjs --create admin@yourdomain.com StrongPass123 "Chief Editor"`) using a Firebase Service Account JSON via `GOOGLE_APPLICATION_CREDENTIALS`.
4. `index.html` is already preconfigured with your `home-data-saver` Firebase Web App config (`apiKey`, `authDomain`, `databaseURL`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`, `measurementId: G-EVN2D7PQ7Y`). Once signed into `#admin`, click **Sync Data to Firestore** on the Dashboard to seed initial posts, categories, and ad settings into Firestore.

### Option B: Supabase
1. Create a Supabase project and run `supabase/schema.sql` in the SQL Editor.
2. Create a storage bucket named `media` (public read, authenticated admin/editor write).
3. Register your admin user in Supabase Auth and set their `public.users.role` to `'admin'` and `auth.users.raw_user_meta_data` `role` to `'admin'`.
4. In **Admin → 12. Website Settings**, select **Supabase**, enter your **Project URL** and **Anon Public Key** (never the `service_role` key), and click **Save All Settings**.

### Media Hosting via Cloudinary (Optional)
- Create an **Unsigned Upload Preset** in Cloudinary and enter your **Cloud Name** and **Upload Preset** in **Website Settings**.

---

## 7. How to Connect Google Analytics 4 & Cloudflare Analytics
1. Open **Admin → 11. Analytics**.
2. Enter your **GA4 Measurement ID** (`G-XXXXXXXXXX`) and/or **Cloudflare Web Analytics Token** and click **Save Configuration**.
3. `index.html` automatically injects the official `gtag.js` / Cloudflare beacon and sends `page_view` events on route changes.
4. To view live metrics inside the Admin Dashboard, connect a server-side reporting proxy URL (querying the GA4 Data API / Cloudflare Analytics GraphQL API) in **Server Analytics JSON Endpoint** and click **Fetch Connected Analytics**.

---

## 8. How to Deploy to Vercel or Netlify
### Deploy on Vercel
1. Push this directory to GitHub/GitLab/Bitbucket and import it in Vercel (Framework Preset: **Other**).
2. `vercel.json` automatically configures security headers (CSP, `X-Frame-Options`, `X-Content-Type-Options`), clean URL rewrites, and `api/seo-meta.js` for crawler-visible `<meta>` tags, `/sitemap.xml`, and `/robots.txt`.
3. Optionally set `SITE_URL`, `SUPABASE_URL`, and `SUPABASE_ANON_KEY` in Vercel Environment Variables so `api/seo-meta.js` serves live article metadata and sitemaps dynamically.

### Deploy on Netlify
1. Connect the repository to Netlify (`netlify.toml` is already included with publish directory `.`, CSP security headers, and SPA redirects).
2. Ensure `sitemap.xml`, `robots.txt`, and `rss.xml` (downloaded/updated from **Admin → SEO Manager**) are committed at the root or served via Netlify Edge Functions.

---

## 9. Feature Matrix: Offline/Local vs. Backend-Required

| Feature | Works Without Backend (Local Browser Mode) | Requires Backend / Server Deployment |
|---|---|---|
| Public Editorial UI, Light/Dark Theme, Mobile Nav | Yes | — |
| Create/Edit/Draft/Schedule/Publish/Delete Posts | Yes (stored in current browser `localStorage`) | Yes for multi-user / cross-device sync |
| Automatic 12-Placement Ad Engine & Preview Tool | Yes | Live AdSense fill & reporting require approved AdSense + server proxy |
| HTML Sanitization, Word Count, Reading Time | Yes | — |
| Search, Categories, Tags, Bookmarks, History | Yes (per-browser) | Yes for cross-device account sync |
| Comments & Moderation Queue | Submitted to connected database | Yes (Firebase Firestore / Supabase) |
| Real Multi-User Auth, RBAC, Media Hosting | — | Yes (Firebase / Supabase / Cloudinary) |
| Real Traffic Charts, GA4 Stats, Cloudflare Bot Logs | Empty `"—"` state (no fake data) | Yes (GA4 / Cloudflare + server reporting endpoint) |
