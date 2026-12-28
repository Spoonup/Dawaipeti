// Pure medicine rules (no imports), so `node --test` can run them.

export type Medicine = {
  id: string;
  name: string;
  strength: string;
  /** Active ingredient as printed on the label. Missing on medicines saved before it was read. */
  ingredient?: string;
  /** "YYYY-MM", or null for "no expiry date". */
  expiry: string | null;
  quantity: number | null;
  /** "Papa": prescribed to one person. A label only, never more details about them. */
  person?: string;
  /** "Always keep at home": earlier expiry alert and a low-stock alert. */
  keep?: boolean;
  /** File name inside the app's photos folder. */
  photo: string | null;
};

export type Fields = Omit<Medicine, 'id' | 'photo'>;

/** What the user is typing on the check and edit screens. */
export type Draft = {
  name: string;
  strength: string;
  ingredient: string;
  /** "MM / YYYY" */
  expiry: string;
  noExpiry: boolean;
  quantity: string;
  person: string;
};

export const blankDraft: Draft = { name: '', strength: '', ingredient: '', expiry: '', noExpiry: false, quantity: '', person: '' };

/** Keeps digits only and adds the slash, so a number pad is enough. */
export function typeExpiry(text: string) {
  const digits = text.replace(/\D/g, '').slice(0, 6);
  return digits.length > 2 ? `${digits.slice(0, 2)} / ${digits.slice(2)}` : digits;
}

/** "MM / YYYY" to "YYYY-MM"; null if it is not a real month and year. */
export function parseExpiry(text: string) {
  const [, month, year] = /^(\d{2}) \/ (20\d{2})$/.exec(text) ?? [];
  return Number(month) >= 1 && Number(month) <= 12 ? `${year}-${month}` : null;
}

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September',
  'October', 'November', 'December'];

export function expiryText(expiry: string | null) {
  if (!expiry) return 'No expiry date';
  const [year, month] = expiry.split('-').map(Number);
  return `${months[month - 1]} ${year}`;
}

export type Status = 'ok' | 'soon' | 'expired' | 'none';

/** A medicine is good until the last day of its expiry month. "soon" is 30 days or less. */
export function statusOf(expiry: string | null, today = new Date()): Status {
  if (!expiry) return 'none';
  const [year, month] = expiry.split('-').map(Number);
  const last = Date.UTC(year, month, 0);
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const days = (last - now) / 86_400_000;
  return days < 0 ? 'expired' : days <= 30 ? 'soon' : 'ok';
}

export const LOW_STOCK = 3;

export const isLow = (m: Pick<Medicine, 'keep' | 'quantity'>) => !!m.keep && m.quantity !== null && m.quantity <= LOW_STOCK;

/** For a medicine that is "soon": its month is this one or the next. */
export function soonText(expiry: string, today = new Date()) {
  const [year, month] = expiry.split('-').map(Number);
  return year === today.getFullYear() && month === today.getMonth() + 1 ? 'This month' : 'Next month';
}

export function draftErrors(d: Draft) {
  const errors: { name?: string; expiry?: string; quantity?: string } = {};
  if (!d.name.trim()) errors.name = 'Type the medicine’s name.';
  if (!d.noExpiry && !parseExpiry(d.expiry)) {
    errors.expiry = d.expiry ? 'Use month and year, like 08 / 2027.' : 'Type the date, or tick “I don’t know”.';
  }
  if (!/^\d{0,4}$/.test(d.quantity)) errors.quantity = 'Use a whole number, or leave it empty.';
  return errors;
}

export function toFields(d: Draft): Fields {
  return {
    name: d.name.trim(),
    strength: d.strength.trim(),
    ingredient: d.ingredient.trim(),
    expiry: d.noExpiry ? null : parseExpiry(d.expiry),
    quantity: d.quantity ? Number(d.quantity) : null,
    person: d.person.trim(),
  };
}

export function toDraft(m: Fields): Draft {
  return {
    name: m.name,
    strength: m.strength,
    ingredient: m.ingredient ?? '',
    expiry: m.expiry ? `${m.expiry.slice(5)} / ${m.expiry.slice(0, 4)}` : '',
    noExpiry: !m.expiry,
    quantity: m.quantity === null ? '' : String(m.quantity),
    person: m.person ?? '',
  };
}
