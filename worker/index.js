/**
 * LIQD x MADA leaderboard proxy (Cloudflare Worker)
 * - Keeps the LIQD API key secret (set with: npx wrangler secret put LIQD_API_KEY)
 * - Fetches the leaderboard, keeps only username + wagered, masks names, caches for CACHE_SECONDS
 * - Returns: { players: [{ username, wagered }], updatedAt }
 *
 * Settings live in wrangler.toml [vars]. Nothing secret goes in this file.
 */
const DEFAULTS = {
  LIQD_API_URL: 'https://liqd.com/api/partner/v1/leaderboard?period=month&sort=wageredUsdc&limit=100',
  AUTH_STYLE: 'bearer',
  RACE_PERIOD: 'month',
  PLACES: '10',
  CACHE_SECONDS: '60',
  ALLOWED_ORIGINS: 'https://sahil2603.github.io,https://liqdvip.com,https://www.liqdvip.com,https://liqd.vip,https://www.liqd.vip',
};

export default {
  async fetch(request, rawEnv, ctx) {
    const env = { ...DEFAULTS, ...rawEnv };   // only LIQD_API_KEY (secret) has to be set in Cloudflare
    const origin = request.headers.get('Origin') || '';
    const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
    const cors = {
      'Access-Control-Allow-Origin': allowed.includes(origin) ? origin : (allowed[0] || '*'),
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Vary': 'Origin',
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (request.method !== 'GET') return new Response('Method not allowed', { status: 405, headers: cors });

    const ttl = Number(env.CACHE_SECONDS || 60);
    const cache = caches.default;
    const cacheKey = new Request(new URL('/__lb', request.url).toString());
    const hit = await cache.match(cacheKey);
    if (hit) return withHeaders(hit, cors);

    try {
      const upstream = buildUpstream(env);
      const res = await fetch(upstream.url, { headers: upstream.headers, cf: { cacheTtl: 0 } });
      if (!res.ok) throw new Error('LIQD API ' + res.status);
      const data = await res.json();
      const players = normalize(data, Number(env.PLACES || 10));
      const body = JSON.stringify({ players, updatedAt: new Date().toISOString() });
      const out = new Response(body, { headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${ttl}` } });
      ctx.waitUntil(cache.put(cacheKey, out.clone()));
      return withHeaders(out, cors);
    } catch (e) {
      return new Response(JSON.stringify({ players: [], error: 'unavailable' }), { status: 502, headers: { ...cors, 'Content-Type': 'application/json' } });
    }
  },
};

function withHeaders(res, extra) {
  const r = new Response(res.body, res);
  for (const [k, v] of Object.entries(extra)) r.headers.set(k, v);
  return r;
}

// Current race window. RACE_PERIOD = "month" (1st 00:00 UTC to 1st of next month) or "custom" (RACE_START / RACE_END)
function raceWindow(env) {
  if (env.RACE_PERIOD === 'custom') return { start: new Date(env.RACE_START), end: new Date(env.RACE_END) };
  const n = new Date();
  return { start: new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), 1)), end: new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth() + 1, 1)) };
}

function buildUpstream(env) {
  const { start, end } = raceWindow(env);
  const fill = s => s.replace('{start}', encodeURIComponent(start.toISOString())).replace('{end}', encodeURIComponent(end.toISOString()))
                     .replace('{startMs}', start.getTime()).replace('{endMs}', end.getTime())
                     .replace('{startS}', Math.floor(start.getTime() / 1000)).replace('{endS}', Math.floor(end.getTime() / 1000))
                     .replace('{startDate}', start.toISOString().slice(0, 10)).replace('{endDate}', end.toISOString().slice(0, 10));
  const url = new URL(fill(env.LIQD_API_URL));
  const headers = { Accept: 'application/json' };
  const style = env.AUTH_STYLE || 'bearer';          // "bearer" | "header:<Name>" | "query:<param>"
  if (style === 'bearer') headers.Authorization = 'Bearer ' + env.LIQD_API_KEY;
  else if (style.startsWith('header:')) headers[style.slice(7)] = env.LIQD_API_KEY;
  else if (style.startsWith('query:')) url.searchParams.set(style.slice(6), env.LIQD_API_KEY);
  return { url: url.toString(), headers };
}

// LIQD partner API: { data: { players: [{ username, ghosted, xp, wageredUsdc, earningsUsdc }], ... } }
// Ghosted players must never be shown publicly; earnings (Mada's commission) never leave the Worker.
function normalize(data, places) {
  const list = Array.isArray(data?.data?.players) ? data.data.players : [];
  return list
    .filter(p => p && !p.ghosted && p.username)
    .map(p => ({ username: String(p.username), wagered: Number(p.wageredUsdc) }))
    .filter(p => isFinite(p.wagered) && p.wagered > 0)
    .sort((a, b) => b.wagered - a.wagered)
    .slice(0, places)
    .map(p => ({ username: mask(p.username), wagered: Math.round(p.wagered * 100) / 100 }));
}

// Full usernames never leave the Worker
function mask(u) { return u.length <= 3 ? u[0] + '**' : u.slice(0, 2) + '*'.repeat(Math.min(4, u.length - 3)) + u.slice(-1); }
