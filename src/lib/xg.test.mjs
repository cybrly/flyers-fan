import test from 'node:test';
import assert from 'node:assert/strict';
import { computeXG, playXG } from './xg.js';

test('computeXG falls with distance and gives tips less than wrist shots', () => {
  const near = computeXG({ x: 80, y: 0, shotType: 'wrist' });
  const far = computeXG({ x: 30, y: 0, shotType: 'wrist' });
  assert.ok(near > 0.2 && near < 0.35);
  assert.ok(far < 0.05);
  assert.ok(computeXG({ x: 80, y: 0, shotType: 'tip-in' }) < near);
  assert.equal(computeXG({ x: 80, y: 0 }), computeXG({ x: -80, y: 0 })); // both ends of the rink
});

test('playXG ignores blocked shots, shootouts and own-zone shots', () => {
  const details = { xCoord: 80, yCoord: 0, shotType: 'wrist', zoneCode: 'O', goalieInNetId: 1 };
  assert.ok(playXG({ typeDescKey: 'shot-on-goal', details }) > 0);
  assert.equal(playXG({ typeDescKey: 'blocked-shot', details }), 0);
  assert.equal(playXG({ typeDescKey: 'goal', details, periodDescriptor: { periodType: 'SO' } }), 0);
  assert.equal(playXG({ typeDescKey: 'shot-on-goal', details: { ...details, zoneCode: 'D' } }), 0);
});
