import assert from 'node:assert/strict';
import { test } from 'node:test';

import { untilDone } from './untilDone.ts';

test('tells the user after each failure and tries again until it works', async () => {
  let tries = 0;
  let told = 0;
  await untilDone(
    async () => {
      if (++tries < 3) throw new Error('full');
    },
    async () => void told++,
  );
  assert.deepEqual([tries, told], [3, 2]);
});
