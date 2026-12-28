// Pure rules for which alerts should exist, so `node --test` can run them.
import { isLow, type Medicine } from '../medicines/medicine.ts';

export type Reminders = { before: boolean; expired: boolean; low: boolean };

export type Alert = { key: string; medicineId: string; at: Date; title: string; body: string };

// iOS keeps only 64 pending notifications per app (Android allows 500). The soonest ones are set,
// and the list is refilled every time the app is opened.
export const MAX_PENDING = 60;

const HOUR = 9;

/**
 * Every alert that should be pending or already sent. Ones with `at` in the future need scheduling;
 * past ones are listed so a late, not yet delivered one is not cancelled.
 *
 * `sentAt` remembers when each alert was set, so it is sent once. A medicine first seen after its
 * day has passed (saved when already expiring, expired or low) is told about a minute from now.
 */
export function planAlerts(medicines: Medicine[], on: Reminders, sentAt: Record<string, number>, now = new Date()) {
  const alerts: Alert[] = [];
  const nextSentAt: Record<string, number> = {};
  const inAMinute = now.getTime() + 60_000;

  for (const m of medicines) {
    const add = (kind: string, at: Date, title: string, body: string) =>
      alerts.push({ key: `${m.id}:${kind}:${at.getTime()}`, medicineId: m.id, at, title, body });
    const called = m.person ? `${m.person}’s ${m.name}` : m.name;
    let gone = false;
    const once = (memo: string, due: number) => {
      const at = sentAt[memo] ?? Math.max(due, inAMinute);
      nextSentAt[memo] = at;
      return new Date(at);
    };

    if (m.expiry) {
      // Good until the last day of the month. Day 0 of the next month is that day, in local time.
      const [year, month] = m.expiry.split('-').map(Number);
      const before = (days: number) => new Date(year, month, -days, HOUR);
      gone = now >= new Date(year, month, 1);
      const dated = (kind: string, due: Date, words: (late: boolean) => string, body: string) => {
        const at = once(`${m.id}:${kind}:${m.expiry}`, due.getTime());
        add(kind, at, words(at > due), body);
      };
      // Once the 30 day alert is due, it says all the 60 day one would.
      if (on.before && m.keep && before(30) > now) {
        dated('early', before(60), (late) => `${called} expires ${late ? 'soon' : 'in 60 days'}`,
          'You always keep it at home. Plan a new one.');
      }
      if (on.before && !gone) {
        dated('soon', before(30), (late) => `${called} expires ${late ? 'soon' : 'in 30 days'}`, 'Time to replace it.');
      }
      if (on.expired) {
        dated('expired', new Date(year, month, 1, HOUR), () => `${called} has expired`, 'Please throw it away.');
      }
    }

    if (on.low && isLow(m) && !gone) {
      add('low', once(m.id, inAMinute), `${called} is running low`, m.quantity ? `Only ${m.quantity} left.` : 'None left.');
    }
  }

  const future = alerts.filter((a) => a.at > now).sort((a, b) => a.at.getTime() - b.at.getTime());
  return {
    alerts: [...alerts.filter((a) => a.at <= now), ...future.slice(0, MAX_PENDING)],
    sentAt: nextSentAt,
  };
}
