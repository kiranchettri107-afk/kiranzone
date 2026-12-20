/**
 * Production SEO Edge / Serverless Handler (Vercel-compatible).
 * Injects dynamic server-rendered Open Graph, Twitter, Canonical, and JSON-LD tags
 * for search crawlers and social link previews, and dynamically serves sitemap.xml & robots.txt.
 *
 * Supports both Firebase Firestore REST API (default: home-data-saver) and optional Supabase.
 * Configure environment variables on Vercel:
 *   SITE_URL=https://yourdomain.com
 *   FIREBASE_PROJECT_ID=home-data-saver
 *   SUPABASE_URL=... (optional)
 *   SUPABASE_ANON_KEY=... (optional)
 */

const fs = require('fs');
const path = require('path');

const escapeAttr = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

const fromFirestoreField = (v) => {
  if (!v || typeof v !== 'object') return '';
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('booleanValue' in v) return v.booleanValue;
  return '';
};

async function fetchPublishedPosts() {
  // 1. Prefer Supabase if explicitly configured
  const sbUrl = process.env.SUPABASE_URL;
  const sbKey = process.env.SUPABASE_ANON_KEY;
  if (sbUrl && sbKey) {
    try {
      const res = await fetch(`${sbUrl}/rest/v1/posts?status=eq.published&select=id,title,description,meta_title,meta_description,image,date,updated,author,category`, {
        headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` }
      });
      if (res.ok) return await res.json();
    } catch { }
  }

  // 2. Fetch published posts from Firebase Firestore REST API
  const projectId = process.env.FIREBASE_PROJECT_ID || 'home-data-saver';
  try {
    const res = await fetch(`https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents:runQuery`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'posts' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'status' },
              op: 'EQUAL',
              value: { stringValue: 'published' }
            }
          }
        }
      })
    });
    if (!res.ok) return [];
    const rows = await res.json();
    return rows
      .filter((r) => r && r.document && r.document.fields)
      .map((r) => {
        const f = r.document.fields;
        const docName = r.document.name || '';
        const id = fromFirestoreField(f.id) || docName.split('/').pop();
        return {
          id,
          title: fromFirestoreField(f.title),
          description: fromFirestoreField(f.description),
          meta_title: fromFirestoreField(f.metaTitle) || fromFirestoreField(f.meta_title),
          meta_description: fromFirestoreField(f.metaDescription) || fromFirestoreField(f.meta_description),
          image: fromFirestoreField(f.image),
          date: fromFirestoreField(f.date),
          updated: fromFirestoreField(f.updated),
          author: fromFirestoreField(f.author),
          category: fromFirestoreField(f.category)
        };
      });
  } catch {
    return [];
  }
}

module.exports = async (req, res) => {
  const siteUrl = (process.env.SITE_URL || `https://${req.headers.host || 'kiranzone.com'}`).replace(/\/$/, '');
  const { type, slug } = req.query || {};

  if (type === 'robots') {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.status(200).send(`User-agent: *\nAllow: /\nDisallow: /#admin\nSitemap: ${siteUrl}/sitemap.xml\n`);
  }

  const posts = await fetchPublishedPosts();

  if (type === 'sitemap') {
    const urls = [
      `<url><loc>${siteUrl}/</loc><changefreq>hourly</changefreq><priority>1.0</priority></url>`,
      ...posts.map((p) => `<url><loc>${siteUrl}/article/${encodeURIComponent(p.id)}</loc><lastmod>${escapeAttr(p.updated || p.date)}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>`)
    ];
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    return res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  ${urls.join('\n  ')}\n</urlset>`);
  }

  const indexPath = path.join(process.cwd(), 'index.html');
  let html = fs.readFileSync(indexPath, 'utf8');

  if (type === 'article' && slug) {
    const post = posts.find((p) => p.id === slug);
    if (post) {
      const title = escapeAttr(post.meta_title || post.title);
      const desc = escapeAttr(post.meta_description || post.description);
      const img = escapeAttr(post.image || `${siteUrl}/assets/kiran-zone-logo.jpg`);
      const canonical = `${siteUrl}/article/${encodeURIComponent(post.id)}`;
      const ldJson = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'NewsArticle',
        headline: post.title,
        description: post.description,
        image: [img],
        datePublished: post.date || undefined,
        dateModified: post.updated || post.date || undefined,
        author: { '@type': 'Person', name: post.author || 'Kiran Zone' },
        publisher: {
          '@type': 'Organization',
          name: 'Kiran Zone',
          logo: { '@type': 'ImageObject', url: `${siteUrl}/assets/kiran-zone-logo.jpg` }
        },
        mainEntityOfPage: canonical
      });
      html = html
        .replace(/<title>.*?<\/title>/, `<title>${title} — Kiran Zone</title>`)
        .replace(/<meta name="description"[\s\S]*?content=".*?">/, `<meta name="description" content="${desc}">`)
        .replace(/<meta property="og:title" content=".*?">/, `<meta property="og:title" content="${title}">`)
        .replace(/<meta property="og:description"[\s\S]*?content=".*?">/, `<meta property="og:description" content="${desc}">`)
        .replace(/<meta property="og:url" content=".*?">/, `<meta property="og:url" content="${canonical}">`)
        .replace(/<meta property="og:image" content=".*?">/, `<meta property="og:image" content="${img}">`)
        .replace(/<meta name="twitter:title" content=".*?">/, `<meta name="twitter:title" content="${title}">`)
        .replace(/<meta name="twitter:description"[\s\S]*?content=".*?">/, `<meta name="twitter:description" content="${desc}">`)
        .replace(/<meta name="twitter:image" content=".*?">/, `<meta name="twitter:image" content="${img}">`)
        .replace(/<link rel="canonical" href=".*?">/, `<link rel="canonical" href="${canonical}">`)
        .replace(/<script type="application\/ld\+json" id="jsonLdSchema">[\s\S]*?<\/script>/, `<script type="application/ld+json" id="jsonLdSchema">${ldJson}</script>`);
    }
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.status(200).send(html);
};
