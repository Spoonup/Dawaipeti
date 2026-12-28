import assert from 'node:assert/strict';
import { test } from 'node:test';

import { blankDraft, draftErrors, parseExpiry, statusOf, toDraft, toFields, typeExpiry } from './medicine.ts';

test('typing an expiry date', () => {
  assert.equal(typeExpiry('08'), '08');
  assert.equal(typeExpiry('082027'), '08 / 2027');
  assert.equal(parseExpiry('08 / 2027'), '2027-08');
  for (const bad of ['13 / 2027', '00 / 2027', '08 / 27', '']) assert.equal(parseExpiry(bad), null);
});

test('status lasts to the end of the month, soon is 30 days', () => {
  const on = (day: number, month: number) => new Date(2026, month - 1, day, 23, 59);
  assert.equal(statusOf('2026-11', on(30, 11)), 'soon');
  assert.equal(statusOf('2026-11', on(1, 12)), 'expired');
  assert.equal(statusOf('2026-12', on(1, 12)), 'soon');
  assert.equal(statusOf('2027-01', on(31, 12)), 'ok'); // 31 days left
  assert.equal(statusOf('2027-01', new Date(2027, 0, 1)), 'soon');
  assert.equal(statusOf(null), 'none');
});

test('a draft needs a name and a date or "I don’t know"', () => {
  assert.deepEqual(Object.keys(draftErrors(blankDraft)), ['name', 'expiry']);
  const unknown = { ...blankDraft, name: ' Dolo ', noExpiry: true };
  assert.deepEqual(draftErrors(unknown), {});
  assert.deepEqual(toFields(unknown), { name: 'Dolo', strength: '', ingredient: '', expiry: null, quantity: null, person: '' });
  const fields = { name: 'Dolo', strength: '650 mg', ingredient: 'Paracetamol', expiry: '2027-08', quantity: 0, person: '' };
  assert.deepEqual(toFields(toDraft(fields)), fields);
});
