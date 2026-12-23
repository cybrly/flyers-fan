// middleware.js — Vercel Edge Middleware.
//
// People get the normal app. Search engines and link-preview bots get the same
// app page with the right title, description, canonical link and share image
// already in the HTML, plus the page's main text, because many of them never
// run JavaScript. The text matches what visitors see once the app loads.
import { pageMeta, siteFor, SITES, PAGE_IDS } from './src/lib/pageMeta.js';
import { signedGoals } from './src/lib/verdict.js';
import { getVerdict, latestVerdicts, longDate, nhl } from './api/_lib/verdict.js';

const BOT_RE = /bot\b|crawler|spider|facebookexternalhit|meta-external|WhatsApp|Pinterest|Telegram|SkypeUriPreview|Embedly|iframely|Cardyb|Mastodon|Slurp|Google-InspectionTool|ia_archiver/i;

export const config = {
  matcher: ['/', '/(dashboard|verdicts|game|schedule|standings|playoffs|roster|goalies|compare|analytics|trends|forecast|coaches|draft|records|definitions|player)', '/game/:id', '/player/:id'],
};

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const link = (href, text) => `<a href="${esc(href)}">${esc(text)}</a>`;
const verdictList = (list) => `<ul>${list.map((v) => `<li>${link(`/game/${v.id}`, v.title)} (${esc(longDate(v.date))}): ${esc(v.headline)}</li>`).join('')}</ul>`;

async function gamePage(id, site) {
  const team = site === SITES.team ? 'PHI' : '';
  const v = await getVerdict(id, team);
  const image = `/api/og?game=${id}`;
  if (v) {
    const when = longDate(v.date);
    return {
      title: `${v.title} | ${site.brand}`,
      desc: `${when}: ${v.headline} ${v.parts.map((p) => `${p.label} ${signedGoals(p.value)}`).join(', ')} (in goals).`,
      image,
      type: 'article',
      body: `<h1>${esc(v.title)}</h1><p>${esc(when)}, ${v.home ? 'home' : 'road'} game.</p><p><strong>${esc(v.headline)}</strong></p><ul>${v.parts.map((p) => `<li>${esc(p.label)} ${signedGoals(p.value)} goals: ${esc(p.text)}</li>`).join('')}</ul><p>${link('/verdicts', 'More game verdicts')} · ${link('/definitions', 'What the stats mean')}</p>`,
    };
  }
  const g = await nhl(`gamecenter/${id}/boxscore`);
  const a = g.awayTeam.commonName.default; const h = g.homeTeam.commonName.default;
  const live = g.gameState === 'LIVE' || g.gameState === 'CRIT';
  const title = live ? `${a} ${g.awayTeam.score ?? 0}, ${h} ${g.homeTeam.score ?? 0} (live)` : `${a} at ${h}, ${longDate(g.gameDate)}`;
  return { title: `${title} | ${site.brand}`, desc: `${a} at ${h}: live score, shot map and expected goals.`, image, body: `<h1>${esc(title)}</h1>` };
}

async function playerPage(id, site) {
  const p = await nhl(`player/${id}/landing`);
  const name = `${p.firstName.default} ${p.lastName.default}`;
  const s = p.featuredStats?.regularSeason?.subSeason;
  const line = !s ? '' : p.position === 'G'
    ? `${s.gamesPlayed} games, ${s.wins} wins, ${(s.savePctg ?? 0).toFixed(3).replace(/^0/, '')} save percentage.`
    : `${s.gamesPlayed} games, ${s.goals} goals, ${s.assists} assists, ${s.points} points.`;
  const team = p.fullTeamName?.default ? ` for the ${p.fullTeamName.default}` : '';
  return {
    title: `${name} Stats & Report Card | ${site.brand}`,
    desc: `${name}${team}. ${line} See how they compare with other NHL players at the same position.`.replace(/\s+/g, ' '),
    image: `/api/og?panel=report&player=${id}`,
    body: `<h1>${esc(name)}</h1><p>${esc(line)}</p>`,
  };
}

async function describe(path, site) {
  const [, page = '', id] = path.split('/');
  if (page === 'game' && /^\d{10}$/.test(id || '')) return gamePage(id, site);
  if (page === 'player' && /^\d{7}$/.test(id || '')) return playerPage(id, site);
  const m = pageMeta(page || 'dashboard', site);
  let body = `<h1>${esc(m.title.split(' | ')[0])}</h1><p>${esc(m.desc)}</p>`;
  if (site === SITES.team && ['', 'dashboard', 'verdicts', 'game'].includes(page)) {
    const list = await latestVerdicts('PHI', page === 'verdicts' ? 20 : 5).catch(() => []);
    if (list.length) body += `<h2>Latest game verdicts</h2>${verdictList(list)}`;
  }
  body += `<nav>${PAGE_IDS.map((p) => link(`/${p}`, pageMeta(p, site).title.split(' | ')[0])).join(' · ')}</nav>`;
  return { ...m, image: '/api/og', body };
}

// Swap the static page's tags for this page's own.
export function fillPage(shell, d, site, path) {
  // "/" shows the dashboard, so both addresses share one canonical link.
  const canonical = `${site.url}${path === '/' || path === '/dashboard' ? '/' : path}`;
  const image = `${site.url}${d.image}`;
  const head = `<title>${esc(d.title)}</title>
    <meta name="description" content="${esc(d.desc)}" />
    <link rel="canonical" href="${esc(canonical)}" />
    <meta property="og:type" content="${d.type || 'website'}" />
    <meta property="og:site_name" content="${site.brand}" />
    <meta property="og:url" content="${esc(canonical)}" />
    <meta property="og:title" content="${esc(d.title)}" />
    <meta property="og:description" content="${esc(d.desc)}" />
    <meta property="og:image" content="${esc(image)}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(d.title)}" />
    <meta name="twitter:description" content="${esc(d.desc)}" />
    <meta name="twitter:image" content="${esc(image)}" />`;
  return shell
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<meta\s+(?:name="(?:description|twitter:[^"]*)"|property="og:[^"]*")[^>]*>/g, '')
    .replace(/<link\s+rel="canonical"[^>]*>/, '')
    .replace('</head>', () => `${head}\n  </head>`)
    .replace('<div id="root"></div>', () => `<div id="root">${d.body}</div>`);
}

const BARE = '<!doctype html><html lang="en"><head><meta charset="utf-8" /></head><body><div id="root"></div></body></html>';

export default async function middleware(request) {
  if (!BOT_RE.test(request.headers.get('user-agent') || '')) return undefined; // people: the normal app
  const url = new URL(request.url);
  const site = siteFor(url.hostname);
  const path = url.pathname.replace(/\/$/, '') || '/';
  try {
    const [d, shell] = await Promise.all([
      describe(path, site),
      fetch(new URL('/index.html', url)).then((r) => (r.ok ? r.text() : BARE)).then((t) => (t.includes('<div id="root"></div>') ? t : BARE)).catch(() => BARE),
    ]);
    return new Response(fillPage(shell, d, site, path), {
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, s-maxage=60, stale-while-revalidate=300' },
    });
  } catch {
    return undefined; // unknown game or the NHL feed is down: serve the normal app
  }
}
