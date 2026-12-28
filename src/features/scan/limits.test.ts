import assert from 'node:assert/strict';
import { test } from 'node:test';

import { takePhotos } from './limits.ts';

test('60 a day, 300 a month, and a refund gives photos back', () => {
  const day = (n: number) => new Date(Date.UTC(2027, 0, n, 6));
  const first = takePhotos('a', 60, day(1));
  assert.equal(takePhotos('a', 1, day(1)).full, 'limit_day');
  first.refund!();
  for (let n = 1; n <= 5; n++) assert.equal(takePhotos('a', 60, day(n)).full, undefined);
  assert.equal(takePhotos('a', 1, day(6)).full, 'limit_month');
  assert.equal(takePhotos('b', 1, day(6)).full, undefined);
  assert.equal(takePhotos('a', 1, new Date(Date.UTC(2027, 1, 1))).full, undefined);
});

test('the whole app has a daily cap', () => {
  const now = new Date(Date.UTC(2028, 0, 1));
  for (let u = 0; u < 50; u++) takePhotos(`u${u}`, 10, now);
  assert.equal(takePhotos('last', 1, now).full, 'limit_app');
});
