import test from 'node:test';
import assert from 'node:assert/strict';
import { FLYERS_CONTRACTS } from './flyersContracts.js';
import { capHitIn, capWagesUrl, findContract } from './playerContracts.js';

const by = (name) => FLYERS_CONTRACTS.find((c) => c.name === name);

test('every Flyers contract has a unique id, a source and sane numbers', () => {
  assert.equal(new Set(FLYERS_CONTRACTS.map((c) => c.id)).size, FLYERS_CONTRACTS.length);
  for (const c of FLYERS_CONTRACTS) {
    assert.match(c.source, /^https:\/\//, c.name);
    assert.doesNotMatch(c.source, /capwages|puckpedia/, c.name);
    if (c.capHit != null) assert.ok(c.capHit >= 775_000 && c.capHit <= 20_800_000, c.name);
  }
});

test('capHitIn follows a signed extension and stops at expiry', () => {
  const f = by('Tyson Foerster');
  assert.equal(capHitIn(f, 2026), 3_750_000);
  assert.equal(capHitIn(f, 2027), 7_100_000);
  assert.equal(capHitIn(f, 2035), null);
  assert.equal(capHitIn(by('Porter Martone'), 2026), null); // figure not confirmed
});

test('findContract matches by id, not shared names', () => {
  assert.equal(findContract(FLYERS_CONTRACTS, { id: '8478439' }).name, 'Travis Konecny');
  assert.equal(findContract(FLYERS_CONTRACTS, { id: 1, name: 'Travis Konecny' }), null);
});

test('capWagesUrl matches their player links', () => {
  assert.equal(capWagesUrl('Porter Martone'), 'https://capwages.com/players/porter-martone');
  assert.equal(capWagesUrl('J.T. Miller'), 'https://capwages.com/players/j-t-miller');
  assert.equal(capWagesUrl('Ryan Nugent-Hopkins'), 'https://capwages.com/players/ryan-nugent-hopkins');
});
