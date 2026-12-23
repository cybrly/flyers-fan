import test from 'node:test';
import assert from 'node:assert/strict';
import { easternToday, gameVerdict, onDashboard, verdictTally } from './verdict.js';

const sum = (v) => Math.round(v.parts.reduce((s, p) => s + p.value, 0) * 10) / 10;

test('the three parts always add up to the goal difference', () => {
  for (const g of [{ us: 2, them: 5, xgUs: 3.44, xgThem: 2.27 }, { us: 4, them: 1, xgUs: 1.96, xgThem: 3.05 }, { us: 3, them: 2, xgUs: 2.5, xgThem: 2.45, shootout: true }]) {
    const v = gameVerdict(g);
    assert.equal(sum(v), v.diff);
  }
});

test('headlines name the biggest cause', () => {
  assert.equal(gameVerdict({ us: 2, them: 5, xgUs: 3.4, xgThem: 2.3 }, 'Flyers').headline, 'Flyers had the better chances but lost on goaltending.');
  assert.equal(gameVerdict({ us: 2, them: 1, xgUs: 1.9, xgThem: 3.8 }, 'Flyers').headline, 'Flyers were outchanced but won on goaltending.');
  assert.equal(gameVerdict({ us: 1, them: 4, xgUs: 1.2, xgThem: 3.9 }, 'Flyers').headline, 'Flyers lost because they were outchanced.');
  assert.equal(gameVerdict({ us: 4, them: 2, xgUs: 4.1, xgThem: 2.0 }, 'Flyers').headline, 'Flyers won by creating the better chances.');
});

test('shootouts count as ties; missing data gives nothing', () => {
  const v = gameVerdict({ us: 2, them: 3, xgUs: 3, xgThem: 2, shootout: true }, 'Flyers');
  assert.equal(v.diff, 0);
  assert.match(v.headline, /shootout after creating the better chances/);
  assert.equal(gameVerdict({ us: 2, them: 3 }), null);
});

test('a verdict leaves the dashboard two days after the game', () => {
  assert.equal(onDashboard('2026-12-21', '2026-12-21'), true);
  assert.equal(onDashboard('2026-12-21', '2026-12-22'), true);
  assert.equal(onDashboard('2026-12-21', '2026-12-23'), false);
  assert.equal(onDashboard('2026-12-31', '2027-01-01'), true);
  assert.equal(easternToday(new Date('2026-12-23T03:00:00Z')), '2026-12-22'); // still Tuesday night in Philly
});

test('season tally', () => {
  const g = (us, them, xgUs, xgThem, shootout) => ({ won: us > them, ...gameVerdict({ us, them, xgUs, xgThem, shootout }) });
  const t = verdictTally([g(2, 5, 3.4, 2.3), g(1, 4, 1.2, 3.9), g(4, 2, 4.1, 2), g(3, 2, 2, 2, true)]);
  assert.deepEqual(t, { wins: 2, losses: 2, won: { chances: 1, shootout: 1 }, lost: { goaltending: 1, chances: 1 }, unlucky: 1 });
});
