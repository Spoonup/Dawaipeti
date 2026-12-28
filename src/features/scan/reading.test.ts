import assert from 'node:assert/strict';
import { test } from 'node:test';

import { aiError, parsePrescription, parseReading, parseRequest } from './reading.ts';

test('request must be a few base64 JPEGs', () => {
  const body = (images: unknown) => JSON.stringify({ images });
  assert.deepEqual(parseRequest(body(['/9j/AAAA'])), ['/9j/AAAA']);
  for (const bad of [[], Array(11).fill('/9j/AAAA'), ['iVBORw0'], ['/9j/ no'], [5], '/9j/'])
    assert.equal(parseRequest(body(bad)), null);
  assert.equal(parseRequest('not json'), null);
});

const sure = { name: true, strength: true, ingredient: true, expiry: true, quantity: true };
const answer = (...medicines: unknown[]) => JSON.stringify({ medicines });

test('unsure or malformed fields come back empty', () => {
  const [m] = parseReading(
    answer({ name: 'Dolo\n650', strength: '650 mg', expiry: '2027-13', quantity: -1, photos: [1, 9],
      sure: { ...sure, strength: false } }),
    2,
  )!;
  assert.deepEqual(m, { name: 'Dolo 650', strength: '', ingredient: '', expiry: '', quantity: null, photos: [0],
    sure: { name: true, strength: false, ingredient: false, expiry: false, quantity: false } });
});

test('nothing readable is an empty list; wrong shape is null', () => {
  assert.deepEqual(parseReading(answer({ name: 'x', sure: {} }, null), 1), []);
  assert.deepEqual(parseReading('```json\n{"medicines":[]}\n```', 1), []);
  assert.equal(parseReading('I cannot help', 1), null);
  assert.equal(parseReading('{"medicines":"Dolo"}', 1), null);
});

test('JSON wrapped in text is still read', () => {
  const json = answer({ name: 'Dolo', ingredient: 'Paracetamol 650 mg', sure });
  for (const wrapped of [`Here it is:\n${json}\nHope that helps.`, `<think>{"a":1}</think>\n\`\`\`json\n${json}\n\`\`\``, `{x} ${json}`])
    assert.equal(parseReading(wrapped, 1)![0].ingredient, 'Paracetamol 650 mg');
});

test('service errors become plain reasons', () => {
  assert.equal(aiError(429), 'rate_limit');
  assert.equal(aiError(402), 'no_credit');
  assert.equal(aiError(403, 'Key limit exceeded (total limit)'), 'no_credit');
  assert.equal(aiError(404, 'No endpoints found matching your data policy'), 'data_policy');
  assert.equal(aiError(401), 'bad_key');
  assert.equal(aiError(404, 'No endpoints found for x'), 'ai_error');
});

test('prescription lines: unsure parts are empty, unreadable lines are kept', () => {
  const lines = parsePrescription(answer(
    { name: 'Tab. Dolo 650', strength: '650 mg', quantity: 6, sure: { name: true, strength: false, quantity: true } },
    { name: 'Azith', strength: '', quantity: null, sure: { name: false } },
  ));
  assert.deepEqual(lines, [
    { name: 'Tab. Dolo 650', strength: '', quantity: 6, sure: { name: true } },
    { name: '', strength: '', quantity: null, sure: { name: false } },
  ]);
  assert.equal(parsePrescription('no idea'), null);
});
