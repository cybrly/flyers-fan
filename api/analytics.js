// api/analytics.js
//
// Team assessment built from MoneyPuck's public data (https://moneypuck.com/data.htm).
//   GET /api/analytics?team=PHI[&season=2026]
//
// MoneyPuck refreshes its files once or twice a day, after games finish, so
// this endpoint doesn't need to be faster than that. The CDN holds each
// team's response for 3 hours and serves the old copy while it rebuilds in
// the background, so visitors never wait on the 8 MB of CSVs behind it.
// The league-wide files are also kept in isolate memory for 30 minutes so
// 32 teams' cache misses don't each download them again.

import { buildAnalytics } from './_lib/analytics.js';

export const config = { runtime: 'edge' };

const MP = 'https://moneypuck.com/moneypuck/playerData';
const HEADERS = { 'user-agent': 'flyers.fan analytics (+https://flyers.fan)' };
const MEM_TTL = 30 * 60 * 1000;
const memo = new Map(); // url -> { at, text }

async function getText(url) {
  const hit = memo.get(url);
  if (hit && Date.now() - hit.at < MEM_TTL) return hit.text;
  const r = await fetch(url, { headers: HEADERS });
  if (!r.ok) throw new Error(`MoneyPuck ${r.status} for ${url.replace(MP, '')}`);
  const text = await r.text();
  memo.set(url, { at: Date.now(), text });
  return text;
}

// MoneyPuck labels a season by its starting year (2026 = 2026-27).
// The new season's files appear in early October.
const currentSeason = () => {
  const d = new Date();
  const y = d.getUTCFullYear();
  return d.getUTCMonth() >= 9 ? y : y - 1;
};

const json = (body, status, cache) => new Response(JSON.stringify(body), {
  status,
  headers: {
    'content-type': 'application/json; charset=utf-8',
    'access-control-allow-origin': '*',
    'cache-control': cache,
  },
});

export default async function handler(req) {
  const url = new URL(req.url);
  const team = (url.searchParams.get('team') || 'PHI').toUpperCase();
  if (!/^[A-Z]{3}$/.test(team)) return json({ error: 'bad team' }, 400, 'no-store');
  const seasonParam = url.searchParams.get('season');
  const season = seasonParam && /^\d{4}$/.test(seasonParam) ? Number(seasonParam) : currentSeason();

  const summary = (f) => `${MP}/seasonSummary/${season}/regular/${f}.csv`;
  try {
    const [teams, skaters, goalies, lines, gbg] = await Promise.all([
      getText(summary('teams')),
      getText(summary('skaters')),
      getText(summary('goalies')),
      getText(summary('lines')),
      // Game-by-game history is per team and optional: trends just go
      // empty if it fails.
      getText(`${MP}/careers/gameByGame/regular/teams/${team}.csv`).catch(() => null),
    ]);
    const data = buildAnalytics({ teams, skaters, goalies, lines, gbg }, team, season);
    if (!data.teamStats.all) return json({ error: `no ${season} data for ${team}` }, 404, 'public, s-maxage=600');
    data.generatedAt = new Date().toISOString();
    data.source = 'MoneyPuck.com';
    return json(data, 200, 'public, max-age=300, s-maxage=10800, stale-while-revalidate=86400');
  } catch (err) {
    return json({ error: String(err.message || err) }, 502, 'public, s-maxage=60');
  }
}
