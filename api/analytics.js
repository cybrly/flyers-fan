// api/analytics.js
//
// Team assessment built from MoneyPuck's public data (https://moneypuck.com/data.htm).
//   GET /api/analytics?team=PHI[&season=2026]
//   GET /api/analytics?player=8478402   one player vs. the rest of the position
//
// MoneyPuck refreshes its files once or twice a day, after games finish, so
// this endpoint doesn't need to be faster than that. The CDN holds each
// team's response for 3 hours and serves the old copy while it rebuilds in
// the background, so visitors never wait on the 8 MB of CSVs behind it.
// (_lib/moneypuck.js also keeps the files in memory for 30 minutes.)

import { buildAnalytics } from './_lib/analytics.js';
import { getReport } from './_lib/report.js';
import { currentSeason, seasonFile, teamGames } from './_lib/moneypuck.js';

export const config = { runtime: 'edge' };

const CACHE = 'public, max-age=300, s-maxage=10800, stale-while-revalidate=86400';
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
  const player = url.searchParams.get('player');
  if (player != null) {
    if (!/^\d{7}$/.test(player)) return json({ error: 'bad player' }, 400, 'no-store');
    try {
      const report = await getReport(player);
      if (!report) return json({ error: 'no data for this player this season' }, 404, 'public, s-maxage=3600');
      return json(report, 200, CACHE);
    } catch (err) {
      return json({ error: String(err.message || err) }, 502, 'public, s-maxage=60');
    }
  }
  const team = (url.searchParams.get('team') || 'PHI').toUpperCase();
  if (!/^[A-Z]{3}$/.test(team)) return json({ error: 'bad team' }, 400, 'no-store');
  const seasonParam = url.searchParams.get('season');
  const season = seasonParam && /^\d{4}$/.test(seasonParam) ? Number(seasonParam) : currentSeason();

  try {
    const [teams, skaters, goalies, lines, gbg] = await Promise.all([
      seasonFile(season, 'teams'),
      seasonFile(season, 'skaters'),
      seasonFile(season, 'goalies'),
      seasonFile(season, 'lines'),
      // Game-by-game history is per team and optional: trends just go
      // empty if it fails.
      teamGames(team).catch(() => null),
    ]);
    const data = buildAnalytics({ teams, skaters, goalies, lines, gbg }, team, season);
    if (!data.teamStats.all) return json({ error: `no ${season} data for ${team}` }, 404, 'public, s-maxage=600');
    data.generatedAt = new Date().toISOString();
    data.source = 'MoneyPuck.com';
    return json(data, 200, CACHE);
  } catch (err) {
    return json({ error: String(err.message || err) }, 502, 'public, s-maxage=60');
  }
}
