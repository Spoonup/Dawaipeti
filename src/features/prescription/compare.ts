// Compares confirmed prescription lines with the saved medicines. Pure, so `node --test` can run it.
// It never substitutes: only the same name and strength counts, never a shared ingredient.
import { type Medicine, statusOf } from '../medicines/medicine.ts';

/** `quantity` is what the user sees and types: digits, or "" when not known. */
export type Line = { name: string; strength: string; quantity: string };

export type Row = {
  name: string;
  strength: string;
  need: number | null;
  /** At home and countable; null when a count is missing. */
  have: number | null;
  /** How many to get; null when the prescription does not say how many. */
  buy: number | null;
  medicine?: Medicine;
  /** "YYYY-MM" of a counted medicine that expires within 30 days. */
  soon?: string;
  note?: string;
};

const forms: Record<string, string> = {
  tab: 'tablet', tabs: 'tablet', tablet: 'tablet', tablets: 'tablet', cap: 'capsule', caps: 'capsule',
  capsule: 'capsule', capsules: 'capsule', syp: 'syrup', syr: 'syrup', syrup: 'syrup', susp: 'syrup',
  suspension: 'syrup', drop: 'drops', drops: 'drops', inj: 'injection', injection: 'injection', cream: 'cream',
  ointment: 'ointment', oint: 'ointment', gel: 'gel',
};
const filler = new Set(['mg', 'mcg', 'g', 'gm', 'ml', 'iu', 'ip', 'bp', 'usp']);

/** "Tab. Pan-D 40mg" to its name ("pand"), form ("tablet") and amounts ({40: "mg"}). */
function identity(m: { name: string; strength: string }) {
  const lower = (text: string) => text.toLowerCase().replace(/(\d),(\d{3})/g, '$1$2').replace(/µg/g, 'mcg');
  const words = (text: string) => lower(text).split(/[^a-z]+/).filter(Boolean);
  const amounts = new Map<string, string>();
  for (const [, number, unit] of lower(`${m.name} ${m.strength}`)
    .matchAll(/(\d+(?:\.\d+)?)(?:\s*(mcg|mg|gm|g|ml|iu|%)(?![a-z]))?/g)) {
    amounts.set(number, (unit === 'gm' ? 'g' : unit) || amounts.get(number) || '');
  }
  return {
    name: words(m.name).filter((w) => !forms[w] && !filler.has(w)).join(''),
    form: words(`${m.name} ${m.strength}`).map((w) => forms[w]).find(Boolean),
    amounts,
  };
}

type Identity = ReturnType<typeof identity>;

const sameName = (a: Identity, b: Identity) =>
  !!a.name && a.name === b.name && (!a.form || !b.form || a.form === b.form);

/** A strength written on one side only is not the same strength. */
const sameStrength = (a: Identity, b: Identity) =>
  a.amounts.size === b.amounts.size &&
  [...a.amounts].every(([number, unit]) => {
    const other = b.amounts.get(number);
    return other !== undefined && (!unit || !other || unit === other);
  });

export function compare(lines: Line[], medicines: Medicine[], today = new Date()) {
  // The same medicine on two lines is one row, so home stock is not counted twice.
  const wanted: { line: Line; id: Identity; need: number | null }[] = [];
  for (const line of lines) {
    const id = identity(line);
    const need = Number(line.quantity) || null;
    const same = wanted.find((w) => sameName(w.id, id) && sameStrength(w.id, id));
    if (same) same.need = same.need === null || need === null ? null : same.need + need;
    else wanted.push({ line, id, need });
  }

  const toBuy: Row[] = [];
  const atHome: Row[] = [];
  for (const { line, id, need } of wanted) {
    const named = medicines.filter((m) => sameName(id, identity(m)));
    const matches = named.filter((m) => sameStrength(id, identity(m)));
    const usable = matches.filter((m) => ['ok', 'soon'].includes(statusOf(m.expiry, today)) && m.quantity !== 0);
    const counted = usable.reduce((sum, m) => sum + (m.quantity ?? 0), 0);
    const have = usable.some((m) => m.quantity === null) ? null : counted;
    const row: Row = { name: line.name.trim(), strength: line.strength.trim(), need, have, buy: null };

    if (usable.length) {
      row.medicine = usable[0];
      row.soon = usable.find((m) => statusOf(m.expiry, today) === 'soon')?.expiry ?? undefined;
      // With a count missing there may be enough, so the user is asked to look.
      if (need === null || have === null || have >= need) atHome.push(row);
      else toBuy.push({ ...row, buy: need - have });
      continue;
    }

    const others = named.filter((m) => !matches.includes(m));
    if (matches.some((m) => statusOf(m.expiry, today) === 'expired')) {
      row.note = 'Yours has expired, so it isn’t counted.';
    } else if (matches.some((m) => !m.expiry && m.quantity !== 0)) {
      row.note = 'Yours has no expiry date, so it isn’t counted. Ask a pharmacist.';
    } else if (others.length) {
      const list = others.map((m) => [m.name, m.strength].filter(Boolean).join(' ')).join(', ');
      row.note = `At home: ${list}. Check the strength with your pharmacist before you use it.`;
    }
    toBuy.push({ ...row, have: 0, buy: need });
  }
  return { toBuy, atHome };
}

export function amountText({ need, have }: Row) {
  const got = have === null ? 'count not known' : have === 0 ? 'have none' : `have ${have}`;
  const text = `${need === null ? 'Amount not given' : `Need ${need}`}, ${got}`;
  return have === null ? `${text}. Check the pack.` : text;
}

/** The plain text sent to WhatsApp or any other app. */
export function shareText({ toBuy, atHome }: ReturnType<typeof compare>) {
  const line = (r: Row) => `- ${[r.name, r.strength].filter(Boolean).join(' ')}`;
  return [
    toBuy.length ? ['To buy:', ...toBuy.map((r) => `${line(r)}${r.buy === null ? '' : `: ${r.buy}`}`)].join('\n') : '',
    atHome.length ? ['Already at home:', ...atHome.map((r) => `${line(r)} (${amountText(r)})`)].join('\n') : '',
    'Please confirm the names and strengths with a pharmacist.',
  ].filter(Boolean).join('\n\n');
}
