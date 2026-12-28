import assert from 'node:assert/strict';
import { test } from 'node:test';

import { type Medicine, soonText, statusOf } from '../medicines/medicine.ts';
import { MAX_PENDING, planAlerts } from './plan.ts';

const on = { before: true, expired: true, low: true };
const med = (over: Partial<Medicine> = {}): Medicine =>
  ({ id: 'a', name: 'Test', strength: '', expiry: '2027-03', quantity: 10, photo: null, ...over });
const day = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()} ${d.getHours()}`;
const jan = new Date(2027, 0, 1);
const kinds = (r: ReturnType<typeof planAlerts>) => r.alerts.map((a) => a.key.split(':')[1]).sort();

test('30 days before the month ends, and the morning after it, in any timezone', () => {
  const zone = process.env.TZ;
  for (const tz of ['Asia/Kolkata', 'America/Los_Angeles', 'Pacific/Auckland']) {
    process.env.TZ = tz;
    const { alerts } = planAlerts([med()], on, {}, new Date(2027, 0, 1));
    assert.deepEqual(alerts.map((a) => day(a.at)), ['2027-3-1 9', '2027-4-1 9'], tz);
    // The alerts agree with what the screens say on those days.
    assert.equal(statusOf('2027-03', alerts[0].at), 'soon');
    assert.equal(statusOf('2027-03', alerts[1].at), 'expired');
  }
  if (zone === undefined) delete process.env.TZ;
  else process.env.TZ = zone;
});

test('leap February and December', () => {
  const at = (expiry: string) => planAlerts([med({ expiry })], on, {}, jan).alerts.map((a) => day(a.at));
  assert.deepEqual(at('2028-02'), ['2028-1-30 9', '2028-3-1 9']);
  assert.deepEqual(at('2027-12'), ['2027-12-1 9', '2028-1-1 9']);
});

test('must-have gets a 60 day alert; undated gets none', () => {
  const early = planAlerts([med({ keep: true })], on, {}, jan).alerts[0];
  assert.equal(day(early.at), '2027-1-30 9');
  assert.deepEqual(planAlerts([med({ expiry: null })], on, {}, jan).alerts, []);
  assert.deepEqual(planAlerts([], on, {}, jan).alerts, []);
});

test('low stock is set once, a minute ahead, and again only after a restock', () => {
  const low = med({ keep: true, quantity: 3, expiry: null });
  const first = planAlerts([low], on, {}, jan);
  assert.equal(first.alerts[0].at.getTime(), jan.getTime() + 60_000);
  const later = planAlerts([{ ...low, quantity: 2 }], on, first.sentAt, new Date(2027, 1, 1));
  assert.equal(later.alerts[0].key, first.alerts[0].key); // same, past, so not sent again
  assert.deepEqual(planAlerts([{ ...low, quantity: 4 }], on, first.sentAt, jan).sentAt, {});
  assert.deepEqual(planAlerts([med({ quantity: 1, expiry: null })], on, {}, jan).alerts, []);
  assert.deepEqual(planAlerts([{ ...low, quantity: null }], on, {}, jan).alerts, []);
  assert.deepEqual(planAlerts([{ ...low, expiry: '2026-11' }], { ...on, expired: false, before: false }, {}, jan).alerts, []);
});

test('switches turn their alerts off', () => {
  const m = [med({ keep: true, quantity: 1 })];
  assert.deepEqual(kinds(planAlerts(m, on, {}, jan)), ['early', 'expired', 'low', 'soon']);
  assert.deepEqual(kinds(planAlerts(m, { ...on, before: false }, {}, jan)), ['expired', 'low']);
  assert.deepEqual(kinds(planAlerts(m, { before: false, expired: false, low: false }, {}, jan)), []);
});

test('only the soonest pending alerts are kept; past ones do not use up the cap', () => {
  const list = Array.from({ length: 50 }, (_, i) => med({ id: `m${i}`, expiry: `${2028 + i}-06` }));
  const old = med({ id: 'old', expiry: '2020-01' });
  const { alerts } = planAlerts([...list.reverse(), old], on, {}, jan);
  const future = alerts.filter((a) => a.at > jan);
  assert.equal(future.length, MAX_PENDING);
  assert.equal(future[1].medicineId, 'm0');
  assert.equal(alerts.length - future.length, 0);
  // The long expired one is told once, straight away.
  assert.equal(future[0].medicineId, 'old');
});

test('saved when already expiring or expired: told once, a minute ahead', () => {
  const now = new Date(2027, 2, 10);
  const soon = planAlerts([med({ keep: true })], on, {}, now);
  assert.deepEqual(kinds(soon), ['expired', 'soon']);
  assert.equal(soon.alerts.find((a) => a.title === 'Test expires soon')!.at.getTime(), now.getTime() + 60_000);
  const next = planAlerts([med()], on, soon.sentAt, new Date(2027, 2, 11));
  assert.equal(next.alerts.filter((a) => a.at > new Date(2027, 2, 11) && a.key.includes(':soon:')).length, 0);

  const gone = planAlerts([med({ expiry: '2027-01' })], on, {}, now);
  assert.deepEqual(gone.alerts.map((a) => a.title), ['Test has expired']);
  assert.equal(planAlerts([med({ expiry: '2027-01' })], on, gone.sentAt, new Date(2027, 2, 11)).alerts[0].at.getTime(),
    now.getTime() + 60_000);
});

test('an alert set on time is not sent again, and names the person', () => {
  const m = [med({ person: 'Papa' })];
  const first = planAlerts(m, on, {}, jan);
  assert.equal(first.alerts[0].title, 'Papa’s Test expires in 30 days');
  const after = new Date(2027, 2, 5);
  assert.deepEqual(planAlerts(m, on, first.sentAt, after).alerts[0], first.alerts[0]);
});

test('soon is this month or next', () => {
  assert.equal(soonText('2027-01', jan), 'This month');
  assert.equal(soonText('2027-02', jan), 'Next month');
});
