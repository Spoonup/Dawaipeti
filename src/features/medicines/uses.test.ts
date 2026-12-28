import assert from 'node:assert/strict';
import { test } from 'node:test';

import { shortUse, table, usesOf } from './uses.ts';

const names = (name: string, ingredient?: string) => usesOf({ name, ingredient })?.uses.map((u) => u.name) ?? null;

test('printed ingredient, as labels write it', () => {
  assert.deepEqual(names('X', 'Paracetamol IP 650 mg'), ['Paracetamol']);
  assert.deepEqual(names('X', 'Each film coated tablet contains: Cetirizine Hydrochloride IP 10 mg. Excipients q.s.'), ['Cetirizine']);
  assert.deepEqual(names('X', 'Pantoprazole Sodium Sesquihydrate 40mg'), ['Pantoprazole']);
  assert.deepEqual(names('X', 'Povidone-Iodine 5% w/v'), ['Povidone iodine']);
  assert.deepEqual(names('X', 'Ibuprofen 400 mg + Paracetamol 325 mg'), ['Ibuprofen', 'Paracetamol']);
});

test('a combination that is not fully known says nothing, whatever the name', () => {
  assert.equal(names('Dolo 650', 'Paracetamol 325 mg + Tramadol 37.5 mg'), null);
  assert.equal(names('Pan D', 'Pantoprazole 40 mg and Itopride 150 mg'), null);
  assert.equal(names('Dolo', 'Sodium Chloride 0.9%'), null);
});

test('by name only for the exact product', () => {
  for (const same of ['Dolo 650', 'DOLO-650 Tablet', 'Dolo 650mg']) assert.deepEqual(names(same), ['Paracetamol']);
  assert.deepEqual(names('Combiflam'), ['Ibuprofen', 'Paracetamol']);
  assert.deepEqual(names('Cetirizine 10 mg', ''), ['Cetirizine']);
  for (const other of ['Pan D', 'Pan-D', 'Dolonex', 'Dolo Cold', 'Allegra M', 'Meftal Spas', 'Levocetirizine M',
    'Ecosprin 75', 'Panadol Extra', 'constructor', ''])
    assert.equal(names(other), null, other);
});

test('a combination does not repeat itself', () => {
  assert.equal(shortUse(usesOf({ name: 'Combiflam' })!.uses), 'Pain, swelling and fever');
});

test('every table entry finds itself', () => {
  for (const e of table) assert.deepEqual(names('X', e.name), [e.name]);
});
