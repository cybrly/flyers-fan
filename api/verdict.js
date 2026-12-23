// api/verdict.js — plain-English reasons games were won or lost.
//   GET /api/verdict?game=2026020587      one game (null until it's final)
//   GET /api/verdict?latest=10[&team=PHI] recent games, newest first
//   GET /api/verdict?month=2026-12[&team=PHI] one month of this season
//   GET /feed.xml                         the same as an RSS feed
import { getVerdict, latestVerdicts, longDate, monthVerdicts } from './_lib/verdict.js';
import { siteFor } from '../src/lib/pageMeta.js';

export const config = { runtime: 'edge' };

const send = (body, type, cache, status = 200) => new Response(body, { status, headers: { 'content-type': `${type}; charset=utf-8`, 'cache-control': cache, 'access-control-allow-origin': '*' } });
const json = (body, cache, status) => send(JSON.stringify(body), 'application/json', cache, status);
const xml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function rss(list, site) {
  const items = list.map((v) => {
    const link = `${site.url}/game/${v.id}`;
    return `<item><title>${xml(v.title)}</title><link>${link}</link><guid>${link}</guid><pubDate>${new Date(`${v.date}T23:59:00-05:00`).toUTCString()}</pubDate><description>${xml(`${longDate(v.date)}. ${v.headline} ${v.parts.map((p) => p.text).join(' ')}`)}</description></item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${xml(`${site.brand} game verdicts`)}</title><link>${site.url}/verdicts</link><description>Why the Flyers won or lost, in plain English.</description><language>en-us</language>${items.join('')}</channel></rss>`;
}

export default async function handler(req) {
  const url = new URL(req.url);
  const q = url.searchParams;
  const team = (q.get('team') || 'PHI').toUpperCase();
  if (!/^[A-Z]{3}$/.test(team)) return json({ error: 'bad team' }, 'no-store', 400);
  try {
    if (q.get('format') === 'rss' || url.pathname.endsWith('/feed.xml')) {
      return send(rss(await latestVerdicts('PHI', 20), siteFor(url.hostname)), 'application/rss+xml', 'public, s-maxage=300, stale-while-revalidate=86400');
    }
    const game = q.get('game');
    if (game) {
      if (!/^\d{10}$/.test(game)) return json({ error: 'bad game' }, 'no-store', 400);
      const v = await getVerdict(game, team);
      return json(v, v ? 'public, s-maxage=86400' : 'public, s-maxage=20');
    }
    const month = q.get('month');
    if (month) {
      if (!/^\d{4}-\d{2}$/.test(month)) return json({ error: 'bad month' }, 'no-store', 400);
      const { list, complete } = await monthVerdicts(team, month);
      // A month that ended over two days ago won't change.
      const over = month < new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 7);
      return json(list, !complete ? 'public, s-maxage=30' : over ? 'public, s-maxage=86400' : 'public, s-maxage=120, stale-while-revalidate=3600');
    }
    const count = Math.min(20, Math.max(1, Number(q.get('latest')) || 10));
    return json(await latestVerdicts(team, count), 'public, s-maxage=120, stale-while-revalidate=86400');
  } catch (err) {
    return json({ error: String(err.message || err) }, 'public, s-maxage=30', 502);
  }
}
