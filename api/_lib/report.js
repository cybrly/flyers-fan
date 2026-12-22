// Player report card: how one player compares with everyone at the same
// position this season. Pure functions apart from getReport.
import { parseCsv } from './analytics.js';
import { currentSeason, seasonFile } from './moneypuck.js';

export const MIN_GP = 10;

const SKATER_COLS = ['playerId', 'name', 'team', 'position', 'situation', 'games_played', 'icetime',
  'onIce_xGoalsPercentage', 'offIce_xGoalsPercentage', 'I_F_goals', 'I_F_points', 'I_F_xGoals', 'OnIce_A_xGoals'];
const GOALIE_COLS = ['playerId', 'name', 'team', 'situation', 'games_played', 'icetime', 'xGoals', 'goals', 'ongoal',
  'highDangerxGoals', 'highDangerGoals'];

const per60 = (v, sec) => (sec > 0 && v != null ? (v / sec) * 3600 : null);
const minus = (a, b) => (a != null && b != null ? a - b : null);

// `key` matches src/data/statGlossary.js. format: how to print the value.
const SKATER_METRICS = [
  { key: 'points60', label: 'Points', format: 'rate', get: (p) => per60(p.all.I_F_points, p.all.icetime) },
  { key: 'goals60', label: 'Goals', format: 'rate', get: (p) => per60(p.all.I_F_goals, p.all.icetime) },
  { key: 'ixg60', label: 'Getting chances', format: 'rate', get: (p) => per60(p.all.I_F_xGoals, p.all.icetime) },
  { key: 'finishing60', label: 'Finishing', format: 'signed', get: (p) => per60(minus(p.all.I_F_goals, p.all.I_F_xGoals), p.all.icetime) },
  { key: 'onXgPct', label: 'Chance share', format: 'pct', get: (p) => p.ev?.onIce_xGoalsPercentage },
  { key: 'rel', label: 'Effect on team', format: 'points', get: (p) => minus(p.ev?.onIce_xGoalsPercentage, p.ev?.offIce_xGoalsPercentage) },
  { key: 'onXga60', label: 'Limiting chances', format: 'rate', lowerBetter: true, get: (p) => per60(p.ev?.OnIce_A_xGoals, p.ev?.icetime) },
];
const GOALIE_METRICS = [
  { key: 'gsax60', label: 'Goals saved', format: 'signed', get: (p) => per60(minus(p.all.xGoals, p.all.goals), p.all.icetime) },
  { key: 'svPct', label: 'Save %', format: 'sv', get: (p) => (p.all.ongoal ? 1 - p.all.goals / p.all.ongoal : null) },
  { key: 'hdGsax60', label: 'Toughest shots', format: 'signed', get: (p) => per60(minus(p.all.highDangerxGoals, p.all.highDangerGoals), p.all.icetime) },
];

const group = (pos) => (pos === 'D' ? 'defensemen' : 'forwards');

// Share of the pool this value beats, 0-100. Ties count as half.
export function percentile(value, pool, lowerBetter = false) {
  if (value == null || !pool.length) return null;
  let below = 0;
  for (const v of pool) below += v === value ? 0.5 : (lowerBetter ? v > value : v < value) ? 1 : 0;
  return Math.round((below / pool.length) * 100);
}

export function buildReport(csv, playerId, isGoalie) {
  const players = new Map();
  for (const r of parseCsv(csv, isGoalie ? GOALIE_COLS : SKATER_COLS, (x) => x.situation === 'all' || x.situation === '5on5')) {
    const p = players.get(r.playerId) || {};
    p[r.situation === 'all' ? 'all' : 'ev'] = r;
    players.set(r.playerId, p);
  }
  const me = players.get(Number(playerId));
  if (!me?.all) return null;
  const mine = isGoalie ? 'goalies' : group(me.all.position);
  const peers = [...players.entries()].filter(([id, p]) => id !== Number(playerId) && p.all?.games_played >= MIN_GP
    && (isGoalie || group(p.all.position) === mine)).map(([, p]) => p);
  const enough = me.all.games_played >= MIN_GP;
  return {
    playerId: String(playerId),
    name: me.all.name,
    team: me.all.team,
    group: mine,
    peers: peers.length,
    gp: me.all.games_played,
    minGp: MIN_GP,
    enough,
    metrics: !enough ? [] : (isGoalie ? GOALIE_METRICS : SKATER_METRICS).map((m) => {
      const value = m.get(me);
      return { key: m.key, label: m.label, format: m.format, value: value ?? null,
        percentile: percentile(value, peers.map(m.get).filter((v) => v != null), m.lowerBetter) };
    }).filter((m) => m.percentile != null),
  };
}

export async function getReport(playerId, season = currentSeason()) {
  return buildReport(await seasonFile(season, 'skaters'), playerId, false)
    || buildReport(await seasonFile(season, 'goalies'), playerId, true);
}
