import test from 'node:test';
import assert from 'node:assert/strict';
import { formatRecord, selectCurrentPlayoffGames, summarizeGames, streakFromGames, hoursSince, isStaleAsOf, scheduleLooksOffseason, cumulativePoints, pointsBehindLeader, gamesRecord, recordStr, seasonGames, playoffPicture, shotTeamId } from './hockey.js';

test('cumulativePoints folds wins/OTL chronologically, ignoring playoffs', () => {
  // newest-first input (as adaptSchedule returns)
  const games = [
    { gameType: 3, w: false, lastPeriodType: 'REG' },          // playoff loss — ignored
    { gameType: 2, w: false, lastPeriodType: 'OT' },           // OTL → +1 (chronologically last)
    { gameType: 2, w: false, lastPeriodType: 'REG' },          // reg loss → +0
    { gameType: 2, w: true,  lastPeriodType: 'REG' },          // win → +2 (chronologically first)
  ];
  // chronological: win(+2)=2, regloss(+0)=2, OTL(+1)=3
  assert.deepEqual(cumulativePoints(games), [2, 2, 3]);
  assert.deepEqual(cumulativePoints([]), []);
  assert.deepEqual(cumulativePoints(null), []);
});

test('summarizeGames counts overtime losses as one standings point', () => {
  const summary = summarizeGames([
    { us: 4, them: 2 },
    { us: 2, them: 3, lastPeriodType: 'OT' },
    { us: 1, them: 5 },
  ]);

  assert.equal(summary.w, 1);
  assert.equal(summary.l, 1);
  assert.equal(summary.otl, 1);
  assert.equal(summary.points, 3);
  assert.equal(summary.pointsPct, 0.5);
  assert.equal(formatRecord(summary), '1-1-1');
});

test('selectCurrentPlayoffGames returns the latest round only', () => {
  const games = [
    { id: 1, seriesStatus: { round: 1, seriesAbbrev: 'R1' } },
    { id: 2, seriesStatus: { round: 1, seriesAbbrev: 'R1' } },
    { id: 3, seriesStatus: { round: 2, seriesAbbrev: 'R2' } },
    { id: 4, seriesStatus: { round: 2, seriesAbbrev: 'R2' } },
  ];

  assert.deepEqual(selectCurrentPlayoffGames(games).map((game) => game.id), [3, 4]);
});

test('streakFromGames counts the leading run of same-result games', () => {
  // newest-first, as adaptSchedule returns
  assert.equal(streakFromGames([{ w: true }, { w: true }, { w: true }, { w: false }]), 'W3');
  assert.equal(streakFromGames([{ w: false }, { w: false }, { w: true }]), 'L2');
  assert.equal(streakFromGames([{ w: true }]), 'W1');
  assert.equal(streakFromGames([]), null);
  assert.equal(streakFromGames(null), null);
});

test('hoursSince handles past, future, and missing dates', () => {
  const now = Date.UTC(2026, 5, 24, 12, 0, 0); // 2026-06-24T12:00:00Z
  assert.equal(hoursSince(new Date(now - 3_600_000).toISOString(), now), 1);
  assert.ok(hoursSince(new Date(now + 7_200_000).toISOString(), now) < 0); // future
  assert.equal(hoursSince(null, now), Infinity);
  assert.equal(hoursSince('not-a-date', now), Infinity);
});

test('isStaleAsOf flags offseason data but not recent or upcoming games', () => {
  const now = Date.UTC(2026, 5, 24, 12, 0, 0); // 2026-06-24
  // Cup Final ~10 days ago → stale (offseason)
  assert.equal(isStaleAsOf('2026-06-14T00:00:00Z', now), true);
  // last night's game → fresh
  assert.equal(isStaleAsOf(new Date(now - 18 * 3_600_000).toISOString(), now), false);
  // a future (FUT) game on the slate → never stale
  assert.equal(isStaleAsOf(new Date(now + 6 * 3_600_000).toISOString(), now), false);
  // missing date counts as stale
  assert.equal(isStaleAsOf(undefined, now), true);
});

test('scheduleLooksOffseason is playoff-aware (no false-positive between rounds)', () => {
  const now = Date.UTC(2026, 5, 24, 12, 0, 0); // 2026-06-24
  const old = '2026-06-14T00:00:00Z'; // ~10 days stale
  const recent = new Date(now - 18 * 3_600_000).toISOString();
  const future = new Date(now + 12 * 3_600_000).toISOString();

  // In-season: an upcoming game on the feed → never offseason.
  assert.equal(scheduleLooksOffseason({ nextGame: { id: 1, startUTC: future }, games: [{ startUTC: old, w: true, gameType: 3 }] }, now), false);
  // Live game in progress → never offseason.
  assert.equal(scheduleLooksOffseason({ liveGame: { id: 1 }, games: [{ startUTC: old, w: false, gameType: 3 }] }, now), false);
  // Between rounds: won last playoff game, nothing scheduled, stale → NOT offseason.
  assert.equal(scheduleLooksOffseason({ games: [{ startUTC: old, w: true, gameType: 3 }] }, now), false);
  // Eliminated: lost last playoff game, nothing scheduled, stale → offseason.
  assert.equal(scheduleLooksOffseason({ games: [{ startUTC: old, w: false, gameType: 3 }] }, now), true);
  // Missed playoffs: last regular-season game, stale, nothing scheduled → offseason.
  assert.equal(scheduleLooksOffseason({ games: [{ startUTC: old, w: false, gameType: 2 }] }, now), true);
  // Recent game (e.g. last night) → not offseason yet.
  assert.equal(scheduleLooksOffseason({ games: [{ startUTC: recent, w: false, gameType: 2 }] }, now), false);
  // Schedule not loaded yet → don't flash offseason.
  assert.equal(scheduleLooksOffseason({ games: [] }, now), false);
  assert.equal(scheduleLooksOffseason(null, now), false);
});

test('pointsBehindLeader reports the points gap to the division leader', () => {
  const car = { abbr: 'CAR', division: 'Metropolitan', divRank: 1, pts: 57 };
  const edm = { abbr: 'EDM', division: 'Pacific', divRank: 1, pts: 58 };
  const phi = { abbr: 'PHI', division: 'Metropolitan', divRank: 6, pts: 36 };
  assert.equal(pointsBehindLeader(phi, [edm, car, phi]), 21);
  assert.equal(pointsBehindLeader(car, [edm, car, phi]), 0);
  assert.equal(pointsBehindLeader(null, []), null);
});

test('gamesRecord keeps OT/SO losses separate from regulation losses', () => {
  const rec = gamesRecord([
    { w: true, gameType: 2, lastPeriodType: 'SO' },
    { w: false, gameType: 2, lastPeriodType: 'OT' },
    { w: false, gameType: 2, lastPeriodType: 'REG' },
    { w: false, gameType: 3, lastPeriodType: 'OT' }, // playoff OT loss is a loss
  ]);
  assert.deepEqual(rec, { w: 1, l: 2, ot: 1 });
  assert.equal(recordStr(rec), '1–2–1');
});

test('seasonGames is 84 from 2026–27', () => {
  assert.equal(seasonGames('20252026'), 82);
  assert.equal(seasonGames('20262027'), 84);
});

test('playoffPicture uses division top 3 + two wild cards, not the top 8', () => {
  const row = (abbr, division, divRank, confRank, pts) => ({ abbr, division, divRank, confRank, pts });
  const conf = [
    row('A1', 'A', 1, 1, 60), row('A2', 'A', 2, 2, 58), row('A3', 'A', 3, 3, 56),
    row('A4', 'A', 4, 4, 54), row('A5', 'A', 5, 5, 52), row('A6', 'A', 6, 6, 50),
    row('M1', 'M', 1, 7, 49), row('M2', 'M', 2, 8, 48), row('M3', 'M', 3, 9, 44), row('M4', 'M', 4, 10, 40),
  ];
  const get = (abbr) => playoffPicture(conf.find((t) => t.abbr === abbr), conf);
  assert.equal(get('A6').isIn, false);              // 6th in points, but out
  assert.equal(get('A6').target.abbr, 'A5');
  assert.equal(get('M3').isIn, true);               // 9th in points, but in
  assert.equal(get('M4').gap, 4);                   // closest route is 3rd in the division
});

test('shotTeamId credits blocked shots to the shooter', () => {
  const roster = [{ playerId: 1, teamId: 6 }, { playerId: 2, teamId: 4 }];
  const details = { shootingPlayerId: 1, blockingPlayerId: 2 };
  assert.equal(shotTeamId({ details: { ...details, eventOwnerTeamId: 6 } }, roster), 6);
  assert.equal(shotTeamId({ details: { ...details, eventOwnerTeamId: 4 } }, roster), 6);
});

test('a multi-day break with a game coming up is not the offseason', () => {
  const now = Date.UTC(2026, 11, 24, 17, 0, 0); // holiday break: last game Dec 21, next Dec 27
  const games = [{ startUTC: '2026-12-22T00:00:00Z', w: false, gameType: 2 }];
  assert.equal(scheduleLooksOffseason({ nextGame: { id: 1, startUTC: '2026-12-28T01:00:00Z' }, games }, now), false);
});
