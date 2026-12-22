import test from 'node:test';
import assert from 'node:assert/strict';
import { GET } from '../og.js';

test('share image is a real PNG, not an empty response', async () => {
  const r = await GET(new Request('https://flyers.fan/api/og'));
  const body = Buffer.from(await r.arrayBuffer());
  assert.ok(body.length > 5000);
  assert.equal(body.subarray(1, 4).toString(), 'PNG');
});
