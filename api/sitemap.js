// /sitemap.xml: every page, plus this season's Flyers games and roster.
import { finishedGames, nhl } from './_lib/verdict.js';
import { currentSeason } from './_lib/moneypuck.js';
import { PAGE_IDS, SITES, siteFor } from '../src/lib/pageMeta.js';

export const config = { runtime: 'edge' };

export default async function handler(req) {
  const site = siteFor(new URL(req.url).hostname);
  const urls = ['/', ...PAGE_IDS.map((p) => `/${p}`)].map((p) => ({ loc: site.url + p }));
  let complete = true;
  if (site === SITES.team) {
    // Not /current: it redirects, and Vercel's edge runtime breaks that redirect.
    const y = currentSeason();
    const [games, roster] = await Promise.all([finishedGames('PHI').catch(() => null), nhl(`roster/PHI/${y}${y + 1}`).catch(() => null)]);
    complete = !!(games && roster);
    for (const g of games || []) urls.push({ loc: `${site.url}/game/${g.id}`, lastmod: g.gameDate });
    for (const p of ['forwards', 'defensemen', 'goalies'].flatMap((k) => roster?.[k] || [])) urls.push({ loc: `${site.url}/player/${p.id}` });
  }
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`;
  return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': `public, s-maxage=${complete ? 3600 : 60}` } });
}
