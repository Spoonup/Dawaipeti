import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Medicine } from '../medicines/medicine.ts';
import { findMedicines, isEmergency, matchByName, parseUpdate, sharedIngredients } from './match.ts';

const med = (name: string, more: Partial<Medicine> = {}): Medicine =>
  ({ id: name, name, strength: '', expiry: '2099-01', quantity: 10, photo: null, ...more });
const list = [
  med('Dolo 650'),
  med('Crocin', { strength: '500mg' }),
  med('Dolo 500', { expiry: '2000-01' }),
  med('Cetzine', { expiry: null }),
  med('Pan 40', { quantity: 0 }),
  med('Pan D', { ingredient: 'Pantoprazole 40 mg + Domperidone 30 mg' }),
];
const names = (found: Medicine[]) => found.map((m) => m.name);
const find = (q: string, symptoms = true) => names(findMedicines(q, list, symptoms).found);

test('by name, leaving out expired, undated and used up', () => {
  assert.deepEqual(find('dol'), ['Dolo 650']);
  assert.deepEqual(find('Crocin 500 mg'), ['Crocin']);
  assert.deepEqual(find('paracetamol'), ['Dolo 650', 'Crocin']);
  assert.deepEqual(find('cetzine'), []);
  assert.deepEqual(find('pan'), ['Pan D']);
  assert.deepEqual(find(''), []);
});

test('by use, only when symptom search is on', () => {
  assert.deepEqual(find('Headache'), ['Dolo 650', 'Crocin']);
  assert.deepEqual(find('I have a sar dard'), ['Dolo 650', 'Crocin']);
  assert.deepEqual(find('acidity'), ['Pan D']);
  assert.deepEqual(find('headache', false), []);
  assert.deepEqual(find('allergy'), []); // the only one has no date
  assert.deepEqual(find('stomach pain'), []); // never widened to painkillers
});

test('a medicine prescribed for one person is not suggested for a complaint', () => {
  const mine = [med('Dolo 650'), med('Crocin', { strength: '500mg', person: 'Papa' })];
  const asked = findMedicines('headache', mine, true);
  assert.deepEqual([names(asked.found), asked.hidden], [['Dolo 650'], 1]);
  assert.deepEqual(names(findMedicines('crocin', mine, true).found), ['Crocin']);
});

test('emergency words', () => {
  for (const q of ['Chest pain', 'I can’t breathe', 'breathing trouble', 'seene mein dard', 'overdose'])
    assert.equal(isEmergency(q), true, q);
  for (const q of ['headache', 'Dolo 650', 'benefits']) assert.equal(isEmergency(q), false, q);
});

test('shared ingredient', () => {
  assert.deepEqual(sharedIngredients(findMedicines('fever', list, true).found),
    [{ ingredient: 'Paracetamol', names: ['Dolo 650', 'Crocin'] }]);
  assert.equal(sharedIngredients([list[0], list[5]]).length, 0);
  // Found even when the other ingredient is not in the table.
  const mixed = med('X', { ingredient: 'Paracetamol 325 mg + Tramadol 37.5 mg' });
  assert.equal(sharedIngredients([list[0], mixed])[0].ingredient, 'Paracetamol');
});

test('which medicine a typed name means', () => {
  assert.deepEqual(names(matchByName('dolo', list)), ['Dolo 650', 'Dolo 500']); // ambiguous
  assert.deepEqual(names(matchByName('dolos 650', list)), ['Dolo 650']);
  assert.deepEqual(names(matchByName('pan d', list)), ['Pan D']);
  assert.deepEqual(matchByName('dol', list), []);
  assert.deepEqual(matchByName('', list), []);
});

test('typed lines', () => {
  const take = (count: number, name: string) => ({ action: 'take', count, name });
  assert.deepEqual(parseUpdate('I took 2 Dolo'), take(2, 'dolo'));
  assert.deepEqual(parseUpdate('I have taken 2 Dolos.'), take(2, 'dolos'));
  assert.deepEqual(parseUpdate('took one of the Crocin today'), take(1, 'crocin'));
  assert.deepEqual(parseUpdate('I’ve taken a Dolo 650'), take(1, 'dolo 650'));
  assert.deepEqual(parseUpdate('I had Dolo 650 2 tablets'), take(2, 'dolo 650'));
  assert.deepEqual(parseUpdate('I took Dolo 650'), { action: 'count', name: 'dolo 650' });
  assert.deepEqual(parseUpdate('I can’t find the Digene. Remove it.'), { action: 'remove', name: 'digene' });
  assert.deepEqual(parseUpdate('I threw the Digene away'), { action: 'remove', name: 'digene' });
  for (const past of ['I removed the Digene', 'removed Digene', 'deleted Digene', 'I’ve deleted my Digene',
    'I can’t find the Digene, removed it'])
    assert.deepEqual(parseUpdate(past), { action: 'remove', name: 'digene' }, past);
  for (const unsure of ['', 'I didn’t remove Dolo', 'Dolo', 'I didn’t take 2 Dolo', 'don’t remove Dolo', 'I took 0 Dolo'])
    assert.equal(parseUpdate(unsure), null, unsure);
});
