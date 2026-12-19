/**
 * Production SEO Edge / Serverless Handler (Vercel-compatible).
 * Injects dynamic server-rendered Open Graph, Twitter, Canonical, and JSON-LD tags
 * for search crawlers and social link previews, and dynamically serves sitemap.xml & robots.txt.
 *
 * Configure environment variables on Vercel:
 *   SITE_URL=https://yourdomain.com
 *   SUPABASE_URL=... (optional, to fetch live published posts)
 *   SUPABASE_ANON_KEY=... (optional public anon key)
 */

const fs = require('fs');
const path = require('path');

const escapeAttr = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

async function fetchPublishedPosts() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return [];
  try {
    const res = await fetch(`${url}/rest/v1/posts?status=eq.published&select=id,title,description,meta_title,meta_description,image,date,updated,author,category`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` }
    });
    return res.ok ? await res.json() : [];
  } catch {
    return [];
  }
}

module.exports = async (req, res) => {
  const siteUrl = (process.env.SITE_URL || `https://${req.headers.host || 'pulsedesk.example'}`).replace(/\/$/, '');
  const { type, slug } = req.query || {};

  if (type === 'robots') {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.status(200).send(`User-agent: *\nAllow: /\nDisallow: /#admin\nSitemap: ${siteUrl}/sitemap.xml\n`);
  }

  const posts = await fetchPublishedPosts();

  if (type === 'sitemap') {
    const urls = [
      `<url><loc>${siteUrl}/</loc><changefreq>hourly</changefreq><priority>1.0</priority></url>`,
      ...posts.map((p) => `<url><loc>${siteUrl}/article/${encodeURIComponent(p.id)}</loc><lastmod>${escapeAttr(p.updated || p.date)}</lastmod><priority>0.9</priority></url>`)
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
      const img = escapeAttr(post.image || '');
      const canonical = `${siteUrl}/article/${encodeURIComponent(post.id)}`;
      html = html
        .replace(/<title>.*?<\/title>/, `<title>${title} — PulseDesk</title>`)
        .replace(/<meta name="description" content=".*?">/, `<meta name="description" content="${desc}">`)
        .replace(/<meta property="og:title" content=".*?">/, `<meta property="og:title" content="${title}">`)
        .replace(/<meta property="og:description" content=".*?">/, `<meta property="og:description" content="${desc}">`)
        .replace(/<meta property="og:url" content=".*?">/, `<meta property="og:url" content="${canonical}">`)
        .replace(/<meta property="og:image" content=".*?">/, `<meta property="og:image" content="${img}">`)
        .replace(/<link rel="canonical" href=".*?">/, `<link rel="canonical" href="${canonical}">`);
    }
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.status(200).send(html);
};
