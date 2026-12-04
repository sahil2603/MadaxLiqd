# Leaderboard proxy (Cloudflare Worker)

Keeps Mada's LIQD API key off the public website. The site calls this Worker; the Worker calls LIQD.

## One-time setup
```
cd worker
npx wrangler login
npx wrangler secret put LIQD_API_KEY      # paste the key when asked (never commit it)
npx wrangler deploy
```
Deploy prints a URL like `https://liqd-mada-leaderboard.<you>.workers.dev`.

## Connect the site
In `assets/site.js` CONFIG:
```
apiUrl: 'https://liqd-mada-leaderboard.<you>.workers.dev',
demo: false,
```

## Settings (wrangler.toml)
- `LIQD_API_URL` – LIQD leaderboard endpoint. Can use `{start}` `{end}` (ISO), `{startMs}` `{endMs}`, `{startDate}` `{endDate}` for the race window.
- `AUTH_STYLE` – `bearer`, `header:<Header-Name>` or `query:<param>` (how LIQD expects the key).
- `RACE_PERIOD` – `month` (1st 00:00 UTC to next 1st) or `custom` with `RACE_START` / `RACE_END`.
- `CACHE_SECONDS` – how long results are cached (default 60).
- `ALLOWED_ORIGINS` – sites allowed to read the leaderboard.

Usernames are masked inside the Worker; only username + wagered are returned.
