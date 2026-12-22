// Pure analytics engine for the /api/analytics endpoint. No fetch, no I/O:
// it takes the raw MoneyPuck CSV text and returns one team's assessment.
// Kept separate from the handler so it can be tested in plain Node
// (see analytics.test.mjs) against downloaded CSVs.
//
// Inputs (MoneyPuck season-summary CSVs, https://moneypuck.com/data.htm):
//   teams, skaters, goalies, lines — season summaries, all 32 teams
//   gbg — that team's game-by-game history (all seasons; filtered here)

// Minimal CSV parser. MoneyPuck files have no quoted fields, so a plain
// split is safe and far cheaper than a general parser on a 3 MB file.
// Only the requested columns are converted, everything else is skipped.
export function parseCsv(text, cols, filter) {
  const lines = text.split('\n');
  const header = lines[0].trim().split(',');
  const idx = {};
  header.forEach((h, i) => { if (!(h in idx)) idx[h] = i; });
  const want = cols.filter((c) => c in idx);
  const out = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;
    const parts = line.split(',');
    const row = {};
    for (const c of want) {
      const v = parts[idx[c]];
      const n = Number(v);
      row[c] = v === '' || v == null ? null : (Number.isNaN(n) ? v : n);
    }
    if (!filter || filter(row)) out.push(row);
  }
  return out;
}

const per60 = (v, sec) => (sec > 0 ? (v / sec) * 3600 : null);
const ratio = (a, b) => (a + b > 0 ? a / (a + b) : null);
const r1 = (v) => (v == null ? null : Math.round(v * 10) / 10);
const r2 = (v) => (v == null ? null : Math.round(v * 100) / 100);
const r3 = (v) => (v == null ? null : Math.round(v * 1000) / 1000);

// Rank `team` among `rows` on `key`. Rank 1 = best.
function rankOf(rows, team, key, lowerBetter = false) {
  const vals = rows.filter((r) => r[key] != null);
  const me = vals.find((r) => r.team === team);
  if (!me) return null;
  return 1 + vals.filter((r) => (lowerBetter ? r[key] < me[key] : r[key] > me[key])).length;
}

const TEAM_COLS = ['team', 'situation', 'games_played', 'iceTime', 'xGoalsFor', 'xGoalsAgainst',
  'goalsFor', 'goalsAgainst', 'shotAttemptsFor', 'shotAttemptsAgainst', 'shotsOnGoalFor', 'shotsOnGoalAgainst'];

function teamMetrics(rows) {
  return rows.map((t) => {
    const sec = t.iceTime;
    return {
      team: t.team,
      gp: t.games_played,
      xgPct: ratio(t.xGoalsFor, t.xGoalsAgainst),
      cfPct: ratio(t.shotAttemptsFor, t.shotAttemptsAgainst),
      xgf60: per60(t.xGoalsFor, sec),
      xga60: per60(t.xGoalsAgainst, sec),
      gf60: per60(t.goalsFor, sec),
      ga60: per60(t.goalsAgainst, sec),
      shPct: t.shotsOnGoalFor ? t.goalsFor / t.shotsOnGoalFor : null,
      svPct: t.shotsOnGoalAgainst ? 1 - t.goalsAgainst / t.shotsOnGoalAgainst : null,
      gf: t.goalsFor, ga: t.goalsAgainst, xgf: t.xGoalsFor, xga: t.xGoalsAgainst,
      // Finishing: goals above expected. Saving: goals prevented vs expected.
      finishing: t.goalsFor - t.xGoalsFor,
      saving: t.xGoalsAgainst - t.goalsAgainst,
    };
  });
}

// Average of the 32 teams' values.
function leagueAvg(rows, key) {
  const vals = rows.map((r) => r[key]).filter((v) => v != null);
  return vals.length ? r3(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
}

const LOWER_BETTER = new Set(['xga60', 'ga60']);
const TEAM_KEYS = ['xgPct', 'cfPct', 'xgf60', 'xga60', 'gf60', 'ga60', 'shPct', 'svPct', 'finishing', 'saving'];

function teamBlock(allRows, team, situation) {
  const rows = teamMetrics(allRows.filter((r) => r.situation === situation));
  const me = rows.find((r) => r.team === team);
  if (!me) return null;
  const out = { gp: me.gp, gf: me.gf, ga: me.ga, xgf: r1(me.xgf), xga: r1(me.xga) };
  for (const k of TEAM_KEYS) {
    const v = me[k];
    out[k] = { value: k.endsWith('Pct') ? r3(v) : r2(v), rank: rankOf(rows, team, k, LOWER_BETTER.has(k)), avg: leagueAvg(rows, k) };
  }
  return out;
}

const SKATER_COLS = ['playerId', 'name', 'team', 'position', 'situation', 'games_played', 'icetime',
  'onIce_xGoalsPercentage', 'offIce_xGoalsPercentage', 'onIce_corsiPercentage',
  'I_F_goals', 'I_F_xGoals', 'I_F_points', 'OnIce_F_goals', 'OnIce_A_goals', 'OnIce_F_xGoals', 'OnIce_A_xGoals'];

function skaters(rows, team) {
  const mine = rows.filter((r) => r.team === team);
  const all = new Map(mine.filter((r) => r.situation === 'all').map((r) => [r.playerId, r]));
  const ev = new Map(mine.filter((r) => r.situation === '5on5').map((r) => [r.playerId, r]));
  const out = [];
  for (const [id, a] of all) {
    const f = ev.get(id);
    if (!f || a.games_played < 1) continue;
    const onPct = f.onIce_xGoalsPercentage;
    const offPct = f.offIce_xGoalsPercentage;
    out.push({
      id: String(id),
      name: a.name,
      pos: a.position,
      gp: a.games_played,
      toi: r1(a.icetime / 60 / a.games_played),
      evToi: r1(f.icetime / 60 / a.games_played),
      g: a.I_F_goals,
      p: a.I_F_points,
      ixg: r1(a.I_F_xGoals),
      gax: r1(a.I_F_goals - a.I_F_xGoals),
      xgPct: r3(onPct),
      cfPct: r3(f.onIce_corsiPercentage),
      relXg: onPct != null && offPct != null ? r3(onPct - offPct) : null,
      evGF: f.OnIce_F_goals,
      evGA: f.OnIce_A_goals,
      evXgf60: r2(per60(f.OnIce_F_xGoals, f.icetime)),
      evXga60: r2(per60(f.OnIce_A_xGoals, f.icetime)),
      // Impact: how far the player's on-ice share sits from the team's
      // off-ice share, scaled by the 5v5 minutes he soaks up. The biggest
      // negative numbers are the biggest drags on the team.
      impact: onPct != null && offPct != null ? r1((onPct - offPct) * f.icetime / 60) : null,
    });
  }
  return out.sort((a, b) => (a.impact ?? 0) - (b.impact ?? 0));
}

const LINE_COLS = ['name', 'team', 'position', 'situation', 'games_played', 'icetime',
  'xGoalsFor', 'xGoalsAgainst', 'goalsFor', 'goalsAgainst', 'shotAttemptsFor', 'shotAttemptsAgainst'];

function lines(rows, team) {
  return rows
    .filter((r) => r.team === team && r.situation === '5on5' && r.icetime >= 30 * 60)
    .map((r) => ({
      name: r.name,
      type: r.position === 'pairing' ? 'pair' : 'line',
      gp: r.games_played,
      min: Math.round(r.icetime / 60),
      xgPct: r3(ratio(r.xGoalsFor, r.xGoalsAgainst)),
      cfPct: r3(ratio(r.shotAttemptsFor, r.shotAttemptsAgainst)),
      gf: r.goalsFor,
      ga: r.goalsAgainst,
    }))
    .sort((a, b) => b.min - a.min);
}

const GOALIE_COLS = ['playerId', 'name', 'team', 'situation', 'games_played', 'icetime', 'xGoals', 'goals', 'ongoal'];

function goalies(rows, team) {
  const all = rows.filter((r) => r.situation === 'all');
  const qualified = all
    .filter((r) => r.games_played >= 10)
    .map((r) => ({ ...r, gsax: r.xGoals - r.goals }))
    .sort((a, b) => b.gsax - a.gsax);
  return all
    .filter((r) => r.team === team)
    .map((r) => {
      const gsax = r.xGoals - r.goals;
      const rank = qualified.findIndex((q) => q.playerId === r.playerId);
      return {
        id: String(r.playerId),
        name: r.name,
        gp: r.games_played,
        shots: r.ongoal,
        ga: r.goals,
        xga: r1(r.xGoals),
        gsax: r1(gsax),
        svPct: r.ongoal ? r3(1 - r.goals / r.ongoal) : null,
        gsax60: r2(per60(gsax, r.icetime)),
        rank: rank >= 0 ? rank + 1 : null,
        rankOf: qualified.length,
      };
    })
    .sort((a, b) => b.gp - a.gp);
}

const GBG_COLS = ['season', 'gameId', 'opposingTeam', 'home_or_away', 'gameDate', 'situation',
  'xGoalsFor', 'xGoalsAgainst', 'goalsFor', 'goalsAgainst', 'shotAttemptsFor', 'shotAttemptsAgainst'];

function games(rows, season) {
  const byGame = new Map();
  for (const r of rows) {
    if (r.season !== season || (r.situation !== 'all' && r.situation !== '5on5')) continue;
    const g = byGame.get(r.gameId) || { id: String(r.gameId), date: String(r.gameDate), opp: r.opposingTeam, home: r.home_or_away === 'HOME' };
    const key = r.situation === 'all' ? 'all' : 'ev';
    g[key] = { xgf: r2(r.xGoalsFor), xga: r2(r.xGoalsAgainst), gf: r.goalsFor, ga: r.goalsAgainst, cf: r.shotAttemptsFor, ca: r.shotAttemptsAgainst };
    byGame.set(r.gameId, g);
  }
  const list = [...byGame.values()].filter((g) => g.all && g.ev).sort((a, b) => a.date.localeCompare(b.date));
  // Rolling 10-game 5v5 xG share and all-situations finishing.
  const W = 10;
  list.forEach((g, i) => {
    const win = list.slice(Math.max(0, i - W + 1), i + 1);
    const sum = (f) => win.reduce((s, x) => s + f(x), 0);
    g.roll = {
      n: win.length,
      evXgPct: r3(ratio(sum((x) => x.ev.xgf), sum((x) => x.ev.xga))),
      evGfPct: r3(ratio(sum((x) => x.ev.gf), sum((x) => x.ev.ga))),
      finishing: r1(sum((x) => x.all.gf - x.all.xgf)),
      saving: r1(sum((x) => x.all.xga - x.all.ga)),
    };
  });
  return list;
}

// Rules that turn numbers into plain-English findings. Severity drives
// sort order and color. Thresholds are deliberately conservative so a
// flag means something; each returns null when it doesn't fire.
function flags({ team, skaterList, lineList, goalieList, gameList }) {
  const out = [];
  const add = (severity, area, title, detail) => out.push({ severity, area, title, detail });
  const all = team.all; const ev = team.ev; const pp = team.pp; const pk = team.pk;
  if (!all || !ev) return out;

  const fin = all.finishing.value;
  if (fin <= -8) add(3, 'Finishing', `Scoring ${Math.abs(fin).toFixed(0)} goals below expected`,
    `All situations, the team ranks #${all.finishing.rank} in goals above expected. The chances are there more often than the goals.`);
  else if (fin >= 8) add(1, 'Finishing', `Scoring ${fin.toFixed(0)} goals above expected`,
    `Ranks #${all.finishing.rank}. Some of that is talent, some is a hot stretch that tends to cool.`);

  // One player carrying the finishing hides how cold everyone else is.
  const hot = [...skaterList].sort((a, b) => b.gax - a.gax)[0];
  if (hot && hot.gax >= 5 && fin - hot.gax <= -8) add(2, 'Finishing', `${hot.name} is masking a cold roster`,
    `He's ${hot.gax.toFixed(1)} goals above his expected. Without him the team is ${Math.abs(fin - hot.gax).toFixed(1)} below.`);

  if (ev.cfPct.rank >= 24) add(2, 'Possession', 'Losing the shot-attempt battle at 5v5',
    `5v5 Corsi ${(ev.cfPct.value * 100).toFixed(1)}%, #${ev.cfPct.rank} of 32.`);
  if (ev.xgPct.rank >= 24) add(3, 'Chance share', 'Getting outchanced at 5v5',
    `5v5 expected-goals share ${(ev.xgPct.value * 100).toFixed(1)}%, #${ev.xgPct.rank} of 32.`);
  else if (ev.xgPct.rank <= 8) add(1, 'Chance share', 'Controlling 5v5 play',
    `5v5 expected-goals share ${(ev.xgPct.value * 100).toFixed(1)}%, #${ev.xgPct.rank} of 32.`);

  if (pp && pp.gf60.rank >= 25) add(2, 'Power play', 'Power play isn\'t converting',
    `5v4 goals per 60 ranks #${pp.gf60.rank}. Expected goals per 60 ranks #${pp.xgf60.rank}.`);
  if (pk && pk.ga60.rank >= 25) add(2, 'Penalty kill', 'Penalty kill is leaking',
    `4v5 goals against per 60 ranks #${pk.ga60.rank}.`);

  for (const g of goalieList) {
    if (g.gp >= 8 && g.gsax <= -5) add(2, 'Goaltending', `${g.name} is ${Math.abs(g.gsax).toFixed(1)} goals below expected`,
      `Save% ${g.svPct?.toFixed(3).slice(1)} over ${g.gp} games.`);
    if (g.gp >= 8 && g.gsax >= 6) add(1, 'Goaltending', `${g.name} is stealing goals`,
      `${g.gsax.toFixed(1)} goals saved above expected${g.rank ? `, #${g.rank} of ${g.rankOf}` : ''}.`);
  }

  skaterList.slice(0, 4).forEach((s, i) => {
    if (s.impact != null && s.impact <= -15 && s.evToi >= 12 && s.relXg <= -0.04) add(i === 0 ? 3 : 2, 'Player impact',
      `${s.name} is ${i === 0 ? 'the biggest' : 'a major'} 5v5 drag`,
      `${(s.xgPct * 100).toFixed(0)}% xG share, ${Math.abs(s.relXg * 100).toFixed(1)} pts below the team without him, ${s.toi} min a night. On ice for ${s.evGF} GF / ${s.evGA} GA at 5v5.`);
  });

  for (const l of lineList) {
    if (l.min >= 100 && l.xgPct != null && l.xgPct < 0.42) add(2, 'Deployment',
      `${l.name} ${l.type === 'pair' ? 'pair' : 'line'} is getting caved`,
      `${(l.xgPct * 100).toFixed(0)}% xG share over ${l.min} 5v5 minutes.`);
    if (l.min >= 100 && l.xgPct != null && l.xgPct >= 0.58) add(1, 'Deployment',
      `${l.name} is the best ${l.type === 'pair' ? 'pair' : 'line'}`,
      `${(l.xgPct * 100).toFixed(0)}% xG share over ${l.min} 5v5 minutes.`);
  }

  if (gameList.length >= 20) {
    const now = gameList[gameList.length - 1].roll.evXgPct;
    const before = gameList[gameList.length - 11]?.roll.evXgPct;
    if (now != null && before != null && Math.abs(now - before) >= 0.04) add(now > before ? 1 : 2, 'Trend',
      now > before ? 'Play has improved over the last 10 games' : 'Play has slipped over the last 10 games',
      `Rolling 5v5 xG share moved from ${(before * 100).toFixed(1)}% to ${(now * 100).toFixed(1)}%.`);
  }

  return out.sort((a, b) => b.severity - a.severity);
}

export function buildAnalytics({ teams, skaters: skaterCsv, goalies: goalieCsv, lines: lineCsv, gbg }, team, season) {
  const teamRows = parseCsv(teams, TEAM_COLS);
  const team5 = {
    all: teamBlock(teamRows, team, 'all'),
    ev: teamBlock(teamRows, team, '5on5'),
    pp: teamBlock(teamRows, team, '5on4'),
    pk: teamBlock(teamRows, team, '4on5'),
  };
  const skaterList = skaters(parseCsv(skaterCsv, SKATER_COLS, (r) => r.team === team), team);
  const goalieList = goalies(parseCsv(goalieCsv, GOALIE_COLS), team);
  const lineList = lines(parseCsv(lineCsv, LINE_COLS, (r) => r.team === team), team);
  const gameList = gbg ? games(parseCsv(gbg, GBG_COLS), season) : [];
  return {
    team,
    season,
    throughDate: gameList.length ? gameList[gameList.length - 1].date : null,
    teamStats: team5,
    skaters: skaterList,
    goalies: goalieList,
    lines: lineList,
    games: gameList,
    flags: flags({ team: team5, skaterList, lineList, goalieList, gameList }),
  };
}
