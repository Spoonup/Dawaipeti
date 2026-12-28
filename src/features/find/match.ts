// Pure matching for Find and for typed stock updates, so `node --test` can run it. No AI is used.
import { type Medicine, statusOf } from '../medicines/medicine.ts';
import { ingredientsOf, usesOf } from '../medicines/uses.ts';

// DRAFT: NOT YET CHECKED BY A PHARMACIST. The complaints, the words for them and the emergency
// words below must be signed off before public launch (MVP plan, "Medicine content"), like uses.ts.

/** What someone may type, and the text to look for in a medicine's use in uses.ts. */
const complaints: [words: string[], use: RegExp][] = [
  [['headache', 'head ache', 'sar dard', 'sir dard', 'pain', 'body pain', 'body ache', 'dard'], /\bpain\b/i],
  [['fever', 'bukhar'], /\bfever\b/i],
  [['period pain', 'period cramps'], /period pain/i],
  [['allergy', 'sneezing', 'runny nose', 'itching', 'khujli'], /allergy|itching/i],
  [['cold', 'common cold', 'zukam', 'jukam'], /\bcold\b/i],
  [['blocked nose', 'stuffy nose'], /blocked nose/i],
  [['acidity', 'heartburn'], /acidity|heartburn/i],
  [['indigestion'], /indigestion/i],
  [['gas', 'bloating'], /\bgas\b|bloating/i],
  [['nausea', 'vomiting', 'ulti'], /^nausea/i],
  [['loose motion', 'loose motions', 'diarrhoea', 'diarrhea', 'dast'], /loose motions/i],
  [['constipation', 'kabz'], /constipation/i],
  [['stomach cramps', 'cramps'], /stomach cramps/i],
  [['cut', 'cuts', 'wound', 'wounds'], /wounds/i],
  [['fungal infection', 'ringworm'], /fungal/i],
];

const emergency = new RegExp(
  '\\b(chest (pain|tightness|pressure)|pain in (the |my )?chest|heart attack|(seene|chhati) (mein |me )?dard|' +
  'breath\\w*|cant breathe|cannot breathe|saans|choking|unconscious|not waking|faint(ed|ing)?|fits|seizures?|' +
  'stroke|(severe|heavy) bleeding|bleeding (heavily|a lot)|poison\\w*|over ?dose|suicid\\w*|snake ?bite)\\b',
);

const clean = (text: string) =>
  text.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

export const isEmergency = (query: string) => emergency.test(clean(query));

const units = new Set(['mg', 'mcg', 'g', 'gm', 'ml', 'iu']);
/** "Dolo-650mg" to ["dolo", "650", "mg"]. */
const words = (text: string) =>
  clean(text).replace(/(\d)([a-z])/g, '$1 $2').replace(/([a-z])(\d)/g, '$1 $2').split(' ').filter(Boolean);
const queryWords = (text: string) => words(text).filter((w) => !units.has(w));

/** Only what can be offered: in date (a medicine with no date is left out too) and not used up. */
const usable = (m: Medicine) => ['ok', 'soon'].includes(statusOf(m.expiry)) && m.quantity !== 0;

/** The user's own medicines for a name, or for a complaint when symptom search is on. */
export function findMedicines(query: string, list: Medicine[], symptoms: boolean) {
  const have = list.filter(usable);
  if (symptoms) {
    const said = clean(query).replace(/^(i have |i am having |ive got |i got )?(a |an |my )?/, '');
    const use = complaints.find(([w]) => w.includes(said))?.[1];
    const all = use ? have.filter((m) => usesOf(m)?.uses.some((u) => use.test(u.use))) : [];
    // Another person's prescription is never offered for a complaint.
    const found = all.filter((m) => !m.person);
    if (all.length) return { bySymptom: true, found, hidden: all.length - found.length };
  }
  const q = queryWords(query);
  if (q.join('').length < 2) return { bySymptom: false, found: [], hidden: 0 };
  const found = have.filter((m) => {
    const hay = words(`${m.name} ${m.strength} ${m.ingredient ?? ''} ${ingredientsOf(m).join(' ')}`);
    return q.every((w) => hay.some((h) => h.startsWith(w)));
  });
  return { bySymptom: false, found, hidden: 0 };
}

/** Ingredients that two or more of these medicines have. */
export function sharedIngredients(medicines: Medicine[]) {
  const by = new Map<string, string[]>();
  for (const m of medicines) {
    for (const i of ingredientsOf(m)) by.set(i, [...(by.get(i) ?? []), m.name]);
  }
  return [...by].filter(([, names]) => names.length > 1).map(([ingredient, names]) => ({ ingredient, names }));
}

/**
 * Every medicine a typed name could mean: all its words are in the name or strength. More than one
 * means the user is asked which. Spelling is not guessed at.
 */
export function matchByName(name: string, list: Medicine[]) {
  const q = queryWords(name);
  if (!q.length) return [];
  return list.filter((m) => {
    const hay = words(`${m.name} ${m.strength}`);
    return q.every((w) => hay.some((h) => w === h || w === `${h}s`));
  });
}

export type Update =
  | { action: 'take'; count: number; name: string }
  | { action: 'remove'; name: string }
  | { action: 'count'; name: string } // took something, but did not say how many
  | null;

const numbers = ['a', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const toCount = (text: string) => (/^\d+$/.test(text) ? Number(text) : text === 'an' ? 1 : Math.max(1, numbers.indexOf(text)));
const amount = `(\\d{1,3}|an|${numbers.join('|')})`;
const form = '(?:tablets?|tabs?|capsules?|pills?)';

/** A typed line such as "I took 2 Dolo". Anything it is not sure of comes back as null. */
export function parseUpdate(text: string): Update {
  const line = text.toLowerCase().replace(/’/g, "'").replace(/[,!?;:]|\.(?!\d)/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/^i've /, 'i have ').replace(/ (please )?(removed?|deleted?) it$/, '')
    .replace(/( (today|tonight|yesterday|now|just now|this (morning|afternoon|evening)))+$/, '');
  const tidy = (name: string) => name.replace(/^(of )?((the|my) )?/, '').replace(new RegExp(` ${form}$`), '');

  const gone = /^(?:please |i )?(?:have )?(?:removed?|deleted?|threw(?: away| out)?|thrown(?: away| out)?|can ?not find|can'?t find) (.+?)(?: away| out)?$/.exec(line);
  if (gone) return { action: 'remove', name: tidy(gone[1].trim()) };

  const took = /^(?:i )?(?:have |just )?(?:took|taken|used|had) (.+)$/.exec(line);
  if (!took) return null;
  const rest = took[1];
  // The number comes first ("2 Dolo"), or last with its unit ("Dolo 650 2 tablets").
  const first = new RegExp(`^${amount}(?: more)?(?: ${form})?(?: of)? (.+)$`).exec(rest);
  const last = new RegExp(`^(.+?) ${amount} ${form}$`).exec(rest);
  const [count, name] = first ? [first[1], first[2]] : last ? [last[2], last[1]] : [null, rest];
  if (count === null) return { action: 'count', name: tidy(name) };
  return toCount(count) ? { action: 'take', count: toCount(count), name: tidy(name) } : null;
}
