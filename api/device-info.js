/**
 * Server-side Device & Network Metadata Endpoint (Vercel-compatible).
 * Returns ONLY real server-observed request headers. Never fabricates ISP, ASN,
 * VPN/proxy risk scores, or hardware identifiers that browsers do not expose.
 */

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  const h = req.headers || {};
  const forwarded = String(h['x-forwarded-for'] || '').split(',')[0].trim();
  const ip = forwarded || String(h['x-real-ip'] || req.socket?.remoteAddress || '').trim() || null;

  const country = h['x-vercel-ip-country'] || null;
  const region = h['x-vercel-ip-country-region'] || null;
  const city = h['x-vercel-ip-city'] ? decodeURIComponent(String(h['x-vercel-ip-city'])) : null;
  const timezone = h['x-vercel-ip-timezone'] || null;

  const approxLocation = [city, region, country].filter(Boolean).join(', ') || null;

  return res.status(200).json({
    ok: true,
    source: ip ? 'vercel-edge-headers' : 'unavailable',
    timestamp: new Date().toISOString(),
    ip,
    country,
    region,
    city,
    timezone,
    approxLocation,
    userAgent: h['user-agent'] || null,
    isp: null,
    asn: null,
    vpnProxyRisk: 'Not configured (connect a verified IP intelligence provider server-side)'
  });
};
