/**
 * LIQD x MADA leaderboard proxy (Cloudflare Worker)
 * - Keeps the LIQD API key secret (set with: npx wrangler secret put LIQD_API_KEY)
 * - Fetches the leaderboard, keeps only username + wagered, masks names, caches for CACHE_SECONDS
 * - Returns: { players: [{ username, wagered }], updatedAt }
 *
 * Settings live in wrangler.toml [vars]. Nothing secret goes in this file.
 */
export default {
  async fetch(request, env, ctx) {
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
                     .replace('{startDate}', start.toISOString().slice(0, 10)).replace('{endDate}', end.toISOString().slice(0, 10));
  const url = new URL(fill(env.LIQD_API_URL));
  const headers = { Accept: 'application/json' };
  const style = env.AUTH_STYLE || 'bearer';          // "bearer" | "header:<Name>" | "query:<param>"
  if (style === 'bearer') headers.Authorization = 'Bearer ' + env.LIQD_API_KEY;
  else if (style.startsWith('header:')) headers[style.slice(7)] = env.LIQD_API_KEY;
  else if (style.startsWith('query:')) url.searchParams.set(style.slice(6), env.LIQD_API_KEY);
  return { url: url.toString(), headers };
}

// Accepts the common shapes casino APIs return and keeps only what the site needs.
function normalize(data, places) {
  const list = [data, data?.data, data?.data?.data, data?.leaderboard, data?.data?.leaderboard, data?.users, data?.players, data?.referrals, data?.results, data?.entries]
    .find(Array.isArray) || [];
  const pick = (o, keys) => { for (const k of keys) if (o && o[k] != null && o[k] !== '') return o[k]; };
  return list.map(o => ({
      username: String(pick(o, ['username', 'userName', 'user_name', 'name', 'displayName', 'display_name', 'user', 'nickname']) ?? ''),
      wagered: Number(pick(o, ['wagered', 'wager', 'totalWagered', 'total_wagered', 'wagerAmount', 'wager_amount', 'wageredUsd', 'amount', 'volume']) ?? 0),
    }))
    .filter(p => p.username && isFinite(p.wagered))
    .sort((a, b) => b.wagered - a.wagered)
    .slice(0, places)
    .map(p => ({ username: mask(p.username), wagered: Math.round(p.wagered * 100) / 100 }));
}

// Full usernames never leave the Worker
function mask(u) { return u.length <= 3 ? u[0] + '**' : u.slice(0, 2) + '*'.repeat(Math.min(4, u.length - 3)) + u.slice(-1); }
