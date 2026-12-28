import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Medicine } from '../medicines/medicine.ts';
import { compare, shareText } from './compare.ts';

const today = new Date(2026, 11, 27);
const med = (name: string, strength: string, quantity: number | null, expiry: string | null = '2027-08'): Medicine =>
  ({ id: name + strength + expiry, name, strength, quantity, expiry, photo: null });
const line = (name: string, quantity = '', strength = '') => ({ name, strength, quantity });
const run = (lines: ReturnType<typeof line>[], home: Medicine[]) => compare(lines, home, today);

test('same name and strength counts, however it is written', () => {
  const r = run([line('Tab. Dolo 650', '6'), line('Pan-D', '5')], [med('Dolo', '650 mg', 10), med('Pan D', '', 6, '2026-12')]);
  assert.equal(r.toBuy.length, 0);
  assert.deepEqual(r.atHome.map((x) => [x.need, x.have, x.soon]), [[6, 10, undefined], [5, 6, '2026-12']]);
});

test('buys only the shortfall, adding up packs and repeated lines', () => {
  const home = [med('Azithral', '500 mg', 1), med('Azithral', '500', 1, '2027-01')];
  const [row] = run([line('Azithral 500', '3'), line('Azithral 500', '2')], home).toBuy;
  assert.deepEqual([row.need, row.have, row.buy], [5, 2, 3]);
});

test('a different medicine or strength is never counted', () => {
  const home = [med('Pan D', '', 10), med('Dolo', '500 mg', 10), med('Montair', '10 mg', 10),
    med('Thyronorm', '50 mg', 10), med('Crocin Syrup', '', 1)];
  const r = run([line('Pan'), line('Dolo 650'), line('Montair LC'), line('Thyronorm', '', '50 mcg'),
    line('Tab Crocin'), line('Paracetamol 500')], home);
  assert.equal(r.atHome.length, 0);
  assert.equal(r.toBuy.length, 6);
  assert.match(r.toBuy[1].note!, /Dolo 500 mg/);
});

test('expired, undated and used up stock does not count', () => {
  const r = run([line('Disprin', '4'), line('Cetzine', '2'), line('Avil', '1')],
    [med('Disprin', '', 9, '2026-11'), med('Cetzine', '', 9, null), med('Avil', '', 0)]);
  assert.deepEqual(r.toBuy.map((x) => [x.have, x.buy]), [[0, 4], [0, 2], [0, 1]]);
  assert.match(r.toBuy[0].note!, /expired/);
  assert.match(r.toBuy[1].note!, /no expiry date/);
});

test('a missing count is said, not guessed', () => {
  const r = run([line('Dolo', '6'), line('Avil')], [med('Dolo', '', null), med('Avil', '', 3)]);
  assert.equal(r.atHome.length, 2);
  assert.match(shareText(r), /Dolo \(Need 6, count not known\. Check the pack\.\)/);
  assert.match(shareText(r), /Avil \(Amount not given, have 3\)/);
});
