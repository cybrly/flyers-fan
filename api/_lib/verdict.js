// Server-side game verdicts, from the same model and rules as Game Tape.
import { playXG } from '../../src/lib/xg.js';
import { gameVerdict, verdictTitle } from '../../src/lib/verdict.js';
import { currentSeason } from './moneypuck.js';

const NHL = 'https://api-web.nhle.com/v1';
const SHOTS = new Set(['goal', 'shot-on-goal', 'missed-shot']);
const done = new Map(); // final games don't change, so keep them in memory

export const nhl = async (path) => {
  const r = await fetch(`${NHL}/${path}`, { headers: { accept: 'application/json', 'user-agent': 'flyers.fan/1.0' }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`NHL ${r.status} for ${path}`);
  return r.json();
};
export const isFinal = (g) => g.gameState === 'FINAL' || g.gameState === 'OFF';

export const longDate = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

// `team` is whose side to tell the story from. If they didn't play, it's the winner.
export function buildVerdict(pbp, team = 'PHI') {
  const { awayTeam: a, homeTeam: h } = pbp;
  if (!isFinal(pbp) || a?.score == null || h?.score == null) return null;
  const home = h.abbrev === team || (a.abbrev !== team && h.score > a.score);
  const [us, them] = home ? [h, a] : [a, h];
  let xgUs = 0; let xgThem = 0;
  for (const p of pbp.plays || []) {
    if (!SHOTS.has(p.typeDescKey)) continue;
    if (p.details?.eventOwnerTeamId === us.id) xgUs += playXG(p); else xgThem += playXG(p);
  }
  const names = { team: us.commonName.default, opp: them.commonName.default };
  const ending = pbp.gameOutcome?.lastPeriodType || pbp.periodDescriptor?.periodType;
  const v = gameVerdict({ us: us.score, them: them.score, xgUs, xgThem, shootout: ending === 'SO' }, `The ${names.team}`);
  if (!v) return null;
  return {
    id: pbp.id, date: pbp.gameDate, home, abbr: us.abbrev, oppAbbr: them.abbrev, ...names,
    us: us.score, them: them.score, won: us.score > them.score, ending,
    title: verdictTitle({ ...names, us: us.score, them: them.score }), ...v,
  };
}

export async function getVerdict(id, team = 'PHI') {
  const key = `${id}:${team}`;
  if (done.has(key)) return done.get(key);
  const v = buildVerdict(await nhl(`gamecenter/${id}/play-by-play`), team);
  if (v) { if (done.size > 300) done.clear(); done.set(key, v); }
  return v;
}

export async function finishedGames(team = 'PHI') {
  const y = currentSeason();
  const { games = [] } = await nhl(`club-schedule-season/${team}/${y}${y + 1}`);
  return games.filter((g) => isFinal(g) && g.gameType !== 1).reverse(); // newest first
}

export async function latestVerdicts(team = 'PHI', count = 10) {
  const games = (await finishedGames(team)).slice(0, count);
  const all = await Promise.all(games.map((g) => getVerdict(g.id, team).catch(() => null)));
  return all.filter(Boolean);
}

// Every verdict from one month ("2026-12"), newest first. `complete` is false
// when a game couldn't be loaded, so the caller can avoid caching the gap.
export async function monthVerdicts(team, month) {
  const games = (await finishedGames(team)).filter((g) => g.gameDate.startsWith(month));
  let complete = true;
  const all = await Promise.all(games.map((g) => getVerdict(g.id, team).catch(() => { complete = false; return null; })));
  return { list: all.filter(Boolean), complete };
}
