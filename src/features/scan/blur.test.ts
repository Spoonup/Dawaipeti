import assert from 'node:assert/strict';
import { test } from 'node:test';

import { BLUR_BELOW, sharpness } from './blur.ts';

const size = 200;
/** Black and white stripes, like print, only in the middle; `soft` blurs it both ways, twice. */
function picture(soft: number) {
  let grey = Array.from({ length: size * size }, (_, i) => {
    const x = i % size;
    const y = Math.floor(i / size);
    return y >= 60 && y < 140 && x >= 40 && x < 160 ? (Math.floor(x / 6) % 2 ? 30 : 220) : 200;
  });
  for (const step of [1, size, 1, size]) {
    grey = grey.map((_, i) => {
      let sum = 0;
      for (let d = -soft; d <= soft; d++) sum += grey[i + d * step] ?? 200;
      return sum / (2 * soft + 1);
    });
  }
  return Uint8Array.from({ length: size * size * 4 }, (_, i) => grey[Math.floor(i / 4)]);
}

test('sharp print passes on a plain background; smeared print does not', () => {
  assert.ok(sharpness(picture(0), size, size) > BLUR_BELOW * 10);
  assert.ok(sharpness(picture(4), size, size) < BLUR_BELOW);
  assert.equal(sharpness(new Uint8Array(size * size * 4), size, size), 0);
});
