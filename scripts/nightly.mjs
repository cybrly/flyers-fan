// Nightly refresh + accuracy audit. Run: node scripts/nightly.mjs [--check]
//
// 1. Rewrites src/data/live.json with facts that change during a season and
//    have no live feed in the browser: head coaches and league averages.
// 2. Audits the feeds the site depends on and the hand-kept facts. Anything
//    that needs a person fails the run, so GitHub emails the repo owner.
//
// The file is only written when a value changes, so quiet nights don't deploy.
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { SEASON, SEASON_GAMES, TEAM_CAPTAINS } from '../src/config.js';
import { COACHES } from '../src/data/coaches.js';
import { getTeamContracts, findContract, CONTRACTS_CHECKED } from '../src/data/playerContracts.js';
import { gamesRecord, recordStr } from '../src/lib/hockey.js';

const NHL = 'https://api-web.nhle.com/v1/';
const LIVE_FILE = new URL('../src/data/live.json', import.meta.url);
const checkOnly = process.argv.includes('--check');
const problems = [];
const notes = [];
const need = (ok, msg) => { if (!ok) problems.push(msg); return ok; };

async function get(url) {
  let last;
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'flyers.fan/nightly', accept: 'application/json' }, signal: AbortSignal.timeout(20000) });
      if (r.ok) return r.json();
      last = new Error(`HTTP ${r.status}`);
    } catch (e) { last = e; }
    await new Promise((res) => setTimeout(res, 1500 * (i + 1)));
  }
  throw new Error(`${url}: ${last.message}`);
}
const nhl = (p) => get(NHL + p);
async function pool(items, n, fn) {
  const out = [];
  const q = items.map((x, i) => [x, i]);
  await Promise.all(Array.from({ length: n }, async () => { while (q.length) { const [x, i] = q.shift(); out[i] = await fn(x); } }));
  return out;
}
const isFinal = (g) => ['OFF', 'FINAL'].includes(g.gameState);
const plain = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/^peter /, 'pete ').trim();

const standings = (await nhl('standings/now')).standings || [];
need(standings.length === 32, `Standings returned ${standings.length} teams, expected 32`);
const inSeason = standings.some((t) => String(t.seasonId) === SEASON && t.gamesPlayed > 0) && standings.some((t) => t.gamesPlayed < SEASON_GAMES);

if (!inSeason) {
  notes.push('No regular season in progress. Nothing to refresh.');
} else {
  const live = JSON.parse(readFileSync(LIVE_FILE, 'utf8'));
  const teams = standings.map((t) => t.teamAbbrev.default);

  const perTeam = await pool(teams, 5, async (abbr) => {
    const [stats, sched] = [await nhl(`club-stats/${abbr}/now`), await nhl(`club-schedule-season/${abbr}/${SEASON}`)];
    const reg = sched.games.filter((g) => g.gameType === 2);
    // Two straight games, so one night of an assistant filling in isn't a hire.
    const names = [];
    for (const g of reg.filter(isFinal).slice(-2)) {
      const info = (await nhl(`gamecenter/${g.id}/right-rail`)).gameInfo;
      names.push(info?.[g.homeTeam.abbrev === abbr ? 'homeTeam' : 'awayTeam']?.headCoach?.default || null);
    }
    return { abbr, stats, reg, coach: names.length === 2 && names[0] === names[1] ? names[0] : null };
  });

  // League averages
  const sum = (kind, field) => perTeam.reduce((a, t) => a + (t.stats[kind] || []).reduce((s, p) => s + (p[field] || 0), 0), 0);
  const round = (n, d) => Number(n.toFixed(d));
  const league = {
    svPct: round(sum('goalies', 'saves') / sum('goalies', 'shotsAgainst'), 3),
    gaa: round((sum('goalies', 'goalsAgainst') * 3600) / sum('goalies', 'timeOnIce'), 2),
    shPct: round(sum('skaters', 'goals') / sum('skaters', 'shots'), 3),
  };
  const sane = need(league.svPct > 0.86 && league.svPct < 0.94 && league.gaa > 2 && league.gaa < 4 && league.shPct > 0.07 && league.shPct < 0.15,
    `League averages look wrong: ${JSON.stringify(league)}`);

  // Coaches: store only teams whose bench differs from the curated table.
  const coaches = { ...(live.coaches || {}) };
  for (const { abbr, coach } of perTeam) {
    const row = COACHES.find((c) => c.abbr === abbr);
    if (!coach || !row) continue;
    if (plain(coach) === plain(row.name)) delete coaches[abbr];
    else {
      if (coaches[abbr]?.name === coach) continue;
      notes.push(`Coach change: ${abbr} is now ${coach} (was ${row.name}). The site shows the new name; add a bio in src/data/coaches.js when convenient.`);
      coaches[abbr] = { name: coach, since: new Date().toISOString().slice(0, 7) };
    }
  }

  const next = { season: SEASON, league: sane ? league : live.league, coaches };
  const text = JSON.stringify(next, null, 2) + '\n';
  if (text !== readFileSync(LIVE_FILE, 'utf8')) {
    if (!checkOnly) writeFileSync(LIVE_FILE, text);
    notes.push(`Updated live.json: ${JSON.stringify(next)}`);
  } else notes.push('live.json already current.');

  // Hand-kept facts
  for (const { abbr, reg } of perTeam) {
    if (reg.length !== SEASON_GAMES) problems.push(`${abbr} has ${reg.length} regular-season games scheduled; the site assumes ${SEASON_GAMES} (src/lib/hockey.js)`);
  }
  await pool(Object.entries(TEAM_CAPTAINS).filter(([, id]) => id), 5, async ([abbr, id]) => {
    const p = await nhl(`player/${id}/landing`);
    if (p.currentTeamAbbrev !== abbr) notes.push(`Captain list: ${p.lastName?.default} is no longer with ${abbr} (src/config.js). Only used as a fallback on Compare.`);
  });
  const rosterNow = await nhl('roster/PHI/current');
  const signed = getTeamContracts('PHI');
  const noDeal = ['forwards', 'defensemen', 'goalies'].flatMap((k) => rosterNow[k] || [])
    .filter((p) => !findContract(signed, { id: p.id })).map((p) => `${p.firstName.default} ${p.lastName.default}`);
  const lapsed = signed.filter((c) => c.endYear && (c.next?.endYear ?? c.endYear) <= Number(SEASON.slice(0, 4))).map((c) => c.name);
  if (noDeal.length) notes.push(`No contract on file for: ${noDeal.join(', ')}. Add them to src/data/flyersContracts.js with a source.`);
  if (lapsed.length) notes.push(`Contracts past their end date: ${lapsed.join(', ')}.`);
  notes.push(`Flyers contracts last checked ${CONTRACTS_CHECKED}.`);

  // Feed shape: a renamed field shows up on the site as "—" or 0.
  const phi = perTeam.find((t) => t.abbr === 'PHI');
  const done = phi.reg.filter(isFinal);
  const has = (o, path) => path.split('.').reduce((v, k) => v?.[k], o) != null;
  const shape = (label, o, paths) => paths.forEach((p) => need(has(o, p), `NHL feed changed: ${label} no longer has "${p}"`));
  shape('standings', standings[0], ['points', 'wins', 'losses', 'otLosses', 'regulationWins', 'regulationPlusOtWins', 'divisionSequence', 'conferenceSequence', 'goalDifferential']);
  shape('club-stats skater', phi.stats.skaters[0], ['goals', 'assists', 'points', 'shots', 'powerPlayGoals', 'avgTimeOnIcePerGame', 'faceoffWinPctg', 'headshot']);
  shape('club-stats goalie', phi.stats.goalies[0], ['savePercentage', 'goalsAgainstAverage', 'shotsAgainst', 'saves', 'overtimeLosses']);
  const gid = phi.stats.goalies[0].playerId;
  const goalie = [...phi.stats.goalies].sort((a, b) => b.gamesPlayed - a.gamesPlayed)[0]?.playerId ?? gid;
  shape('goalie game log', (await nhl(`player/${goalie}/game-log/${SEASON}/2`)).gameLog?.[0], ['shotsAgainst', 'goalsAgainst', 'toi', 'opponentAbbrev']);
  shape('player landing (goalie)', await nhl(`player/${goalie}/landing`), ['featuredStats.regularSeason.subSeason.savePctg', 'featuredStats.regularSeason.subSeason.goalsAgainstAvg']);
  shape('Edge goalie', await nhl(`edge/goalie-detail/${goalie}/${SEASON}/2`), ['stats.gamesAbove900.value', 'shotLocationSummary.0.savePctgLeagueAvg']);
  shape('Edge team', await nhl(`edge/team-comparison/4/${SEASON}/2`), ['skatingSpeedDetails.maxSkatingSpeed.imperial', 'shotDifferential.sogDifferential', 'zoneTimeDetails.offensiveZonePctg']);
  const top = [...phi.stats.skaters].sort((a, b) => b.points - a.points)[0].playerId;
  shape('Edge skater', await nhl(`edge/skater-detail/${top}/${SEASON}/2`), ['topShotSpeed.imperial', 'skatingSpeed.speedMax.imperial', 'skatingSpeed.burstsOver20.value']);
  const last = done.at(-1);
  const pbp = await nhl(`gamecenter/${last.id}/play-by-play`);
  shape('play-by-play shot', pbp.plays.find((p) => p.typeDescKey === 'shot-on-goal'), ['details.xCoord', 'details.yCoord', 'details.zoneCode', 'details.shootingPlayerId', 'details.shotType', 'details.eventOwnerTeamId']);
  shape('right-rail', await nhl(`gamecenter/${last.id}/right-rail`), ['gameInfo.referees.0.fullName.default', 'gameInfo.homeTeam.headCoach.default', 'teamGameStats.0.homeValue']);
  const ms = (await get('https://api.nhle.com/stats/rest/en/milestones/skaters')).data;
  if (ms?.length) shape('milestones', ms[0], ['milestone', 'milestoneAmount', 'playerFullName', 'teamAbbrev']);

  // Same record two ways: the schedule must add up to the standings.
  const row = standings.find((t) => t.teamAbbrev.default === 'PHI');
  const fromGames = recordStr(gamesRecord(done.map((g) => {
    const home = g.homeTeam.abbrev === 'PHI';
    return { gameType: 2, lastPeriodType: g.gameOutcome?.lastPeriodType, w: (home ? g.homeTeam : g.awayTeam).score > (home ? g.awayTeam : g.homeTeam).score };
  })));
  const official = recordStr({ w: row.wins, l: row.losses, ot: row.otLosses });
  need(fromGames === official, `Flyers record mismatch: schedule says ${fromGames}, standings say ${official}`);
  need(row.points === row.wins * 2 + row.otLosses, 'Flyers points do not equal 2 x wins + OT losses');
}

const report = [
  `# Nightly audit ${new Date().toISOString().slice(0, 10)}`,
  problems.length ? `\n## Needs attention (${problems.length})\n${problems.map((p) => `- ${p}`).join('\n')}` : '\nAll checks passed.',
  `\n## Notes\n${notes.map((n) => `- ${n}`).join('\n')}`,
].join('\n');
console.log(report);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report + '\n');
process.exitCode = problems.length ? 1 : 0;
