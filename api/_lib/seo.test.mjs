import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildVerdict } from './verdict.js';
import { fillPage, config } from '../../middleware.js';
import { PAGE_IDS, SITES, pageMeta, siteFor } from '../../src/lib/pageMeta.js';
import { verdictPost } from '../../src/lib/verdict.js';

const pbp = {
  id: 2026020001, gameDate: '2026-10-08', gameState: 'OFF', gameOutcome: { lastPeriodType: 'REG' },
  awayTeam: { id: 1, abbrev: 'CBJ', score: 1, commonName: { default: 'Blue Jackets' } },
  homeTeam: { id: 4, abbrev: 'PHI', score: 2, commonName: { default: 'Flyers' } },
  plays: [4, 4, 1].map((t) => ({ typeDescKey: 'goal', details: { eventOwnerTeamId: t, xCoord: 80, yCoord: 2, zoneCode: 'O', shotType: 'wrist', goalieInNetId: 9 } })),
};

test('server verdict tells the chosen team\'s side', () => {
  assert.equal(buildVerdict(pbp).title, 'Why the Flyers beat the Blue Jackets, 2–1');
  assert.equal(buildVerdict(pbp, 'CBJ').title, 'Why the Blue Jackets lost to the Flyers, 2–1');
  assert.equal(buildVerdict(pbp, '').won, true); // neutral site: the winner's side
  assert.equal(buildVerdict({ ...pbp, gameState: 'LIVE' }), null);
  assert.ok(verdictPost(buildVerdict(pbp)).length < 230); // leaves room for the link
});

test('crawler page: one title, one canonical, escaped text', () => {
  const shell = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  const html = fillPage(shell, { title: 'A & "B" $& <x>', desc: 'd', image: '/api/og', body: '<h1>Hi</h1>' }, SITES.team, '/analytics');
  assert.equal(html.match(/<title>/g).length, 1);
  assert.equal(html.match(/rel="canonical"/g).length, 1);
  assert.equal(html.match(/property="og:image"/g).length, 1);
  assert.match(html, /<title>A &amp; &quot;B&quot; \$&amp; &lt;x&gt;<\/title>/);
  assert.match(html, /canonical" href="https:\/\/www\.flyers\.fan\/analytics"/);
  assert.match(html, /<div id="root"><h1>Hi/);
  assert.match(html, /<script type="module"/);
});

test('every page has its own title and reaches the middleware', () => {
  assert.equal(new Set(PAGE_IDS.map((p) => pageMeta(p).title)).size, PAGE_IDS.length);
  for (const p of PAGE_IDS) assert.ok(config.matcher[1].includes(p), p);
  assert.equal(siteFor('www.scumbag.hockey'), SITES.league);
  assert.equal(siteFor('www.flyers.fan'), SITES.team);
});
