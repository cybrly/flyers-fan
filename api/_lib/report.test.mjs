import test from 'node:test';
import assert from 'node:assert/strict';
import { buildReport, percentile } from './report.js';

test('percentile: higher, lower-is-better, ties', () => {
  assert.equal(percentile(3, [1, 2, 4, 5]), 50);
  assert.equal(percentile(9, [1, 2, 4, 5]), 100);
  assert.equal(percentile(1, [2, 3], true), 100);
  assert.equal(percentile(2, [2, 2]), 50);
  assert.equal(percentile(null, [1]), null);
});

const head = 'playerId,name,team,position,situation,games_played,icetime,onIce_xGoalsPercentage,offIce_xGoalsPercentage,I_F_goals,I_F_points,I_F_xGoals,OnIce_A_xGoals';
const row = (id, pos, gp, goals, xga) => ['all', '5on5'].map((s) => `${id},P${id},PHI,${pos},${s},${gp},36000,0.5,0.45,${goals},${goals},5,${xga}`).join('\n');
const csv = [head, row(1, 'C', 20, 10, 20), row(2, 'L', 20, 5, 25), row(3, 'D', 20, 30, 1), row(4, 'R', 3, 99, 1)].join('\n');

test('compares only with qualified players at the same position', () => {
  const r = buildReport(csv, '1', false);
  assert.equal(r.group, 'forwards');
  assert.equal(r.peers, 1);
  const by = Object.fromEntries(r.metrics.map((m) => [m.key, m]));
  assert.equal(by.goals60.value, 1);
  assert.equal(by.goals60.percentile, 100);
  assert.equal(by.onXga60.percentile, 100); // fewer chances against is better
});

test('too few games, and unknown players', () => {
  const r = buildReport(csv, '4', false);
  assert.equal(r.enough, false);
  assert.deepEqual(r.metrics, []);
  assert.equal(buildReport(csv, '99', false), null);
});
