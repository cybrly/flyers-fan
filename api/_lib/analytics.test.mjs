// Run: node api/_lib/analytics.test.mjs [dataDir]
// Checks buildAnalytics against downloaded MoneyPuck CSVs.
import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { buildAnalytics, parseCsv } from './analytics.js';

// parseCsv basics
const rows = parseCsv('a,b,c\n1,x,\n2,y,3\n', ['a', 'c', 'missing']);
assert.deepEqual(rows, [{ a: 1, c: null }, { a: 2, c: 3 }]);

const dir = process.argv[2];
if (dir && existsSync(`${dir}/teams.csv`)) {
  const read = (f) => readFileSync(`${dir}/${f}`, 'utf8');
  const t0 = Date.now();
  const out = buildAnalytics({ teams: read('teams.csv'), skaters: read('skaters.csv'), goalies: read('goalies.csv'),
    lines: read('lines.csv'), gbg: existsSync(`${dir}/phi_gbg.csv`) ? read('phi_gbg.csv') : null }, 'PHI', 2026);
  const ms = Date.now() - t0;
  assert.ok(out.teamStats.all && out.teamStats.ev);
  assert.ok(out.skaters.length > 15);
  assert.ok(out.goalies.length >= 1);
  console.log(JSON.stringify({ ms, bytes: JSON.stringify(out).length, through: out.throughDate, games: out.games.length,
    all: out.teamStats.all.finishing, ev: out.teamStats.ev.xgPct, drag: out.skaters.slice(0, 3).map((s) => [s.name, s.impact, s.relXg]),
    goalies: out.goalies, flags: out.flags }, null, 1));
}
console.log('analytics tests ok');
