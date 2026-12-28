// What common household medicines are used for. Pure (no imports), so `node --test` can run it.
//
// DRAFT: NOT YET CHECKED BY A PHARMACIST. A pharmacist must sign off every use, caution and brand
// below before public launch (MVP plan, "Medicine content"). The AI never supplies any of this.
// ponytail: a small hand-written table. Common Drug Codes for India is the planned replacement,
// once its licence has been read.

export type Use = { name: string; use: string; caution: string };
type Entry = Use & { aliases: string[] };

const entry = (name: string, use: string, caution: string, ...aliases: string[]): Entry =>
  ({ name, use, caution, aliases: [name.toLowerCase(), ...aliases] });

export const table: Entry[] = [
  entry('Paracetamol', 'Fever and pain', 'Don’t take it with another medicine that has paracetamol. Ask a doctor first if you have liver disease.', 'acetaminophen'),
  entry('Ibuprofen', 'Pain, swelling and fever', 'Take with food. Ask a doctor first if you have stomach ulcers, kidney or heart trouble, or are pregnant.'),
  entry('Aspirin', 'Pain and fever. Low doses are for the heart, only if a doctor said so', 'Not for children or teenagers. Ask a doctor first if you have ulcers or take blood thinners.', 'acetylsalicylic acid'),
  entry('Diclofenac', 'Pain and swelling', 'Ask a doctor first if you have stomach ulcers, kidney or heart trouble, or are pregnant.'),
  entry('Mefenamic acid', 'Period pain and other pain', 'Take with food. Ask a doctor first if you have stomach ulcers or kidney trouble.'),
  entry('Cetirizine', 'Allergy: sneezing, runny nose, itching', 'Can make you sleepy. Take care when driving.'),
  entry('Levocetirizine', 'Allergy: sneezing, runny nose, itching', 'Can make you sleepy. Ask a doctor first if you have kidney disease.'),
  entry('Fexofenadine', 'Allergy: sneezing, runny nose, itching', 'Don’t take it with fruit juice.'),
  entry('Loratadine', 'Allergy: sneezing, runny nose, itching', 'Ask a doctor first if you have liver disease.'),
  entry('Chlorpheniramine', 'Allergy and cold symptoms', 'Makes you sleepy. Don’t drive or drink alcohol after it.', 'chlorphenamine'),
  entry('Pheniramine', 'Allergy and itching', 'Makes you sleepy. Don’t drive or drink alcohol after it.'),
  entry('Pantoprazole', 'Acidity and heartburn', 'If you need it for more than two weeks, see a doctor.'),
  entry('Omeprazole', 'Acidity and heartburn', 'If you need it for more than two weeks, see a doctor.'),
  entry('Rabeprazole', 'Acidity and heartburn', 'If you need it for more than two weeks, see a doctor.'),
  entry('Famotidine', 'Acidity and heartburn', 'Ask a doctor first if you have kidney disease.'),
  entry('Domperidone', 'Nausea and vomiting', 'Ask a doctor first if you have heart trouble or take other medicines.'),
  entry('Ondansetron', 'Nausea and vomiting', 'Ask a doctor first if you have heart trouble or are pregnant.'),
  entry('Loperamide', 'Loose motions', 'Not for small children, or with fever or blood in the stool. Keep drinking fluids.'),
  entry('Oral rehydration salts', 'Replacing fluid lost in loose motions or vomiting', 'Mix with the amount of clean water written on the pack.', 'ors'),
  entry('Dicyclomine', 'Stomach cramps', 'Not for babies. Ask a doctor first if you have glaucoma or prostate trouble.', 'dicycloverine'),
  entry('Hyoscine butylbromide', 'Stomach cramps', 'Ask a doctor first if you have glaucoma or prostate trouble.'),
  entry('Lactulose', 'Constipation', 'Ask a doctor first if you have diabetes.'),
  entry('Ispaghula', 'Constipation', 'Take with a full glass of water.', 'ispaghula husk', 'isabgol', 'psyllium husk'),
  entry('Bisacodyl', 'Constipation', 'Only for a few days. Not for stomach pain with no known cause.'),
  entry('Aluminium hydroxide', 'Acidity and indigestion', 'Keep a two hour gap from other medicines. Ask a doctor first if you have kidney disease.'),
  entry('Magnesium hydroxide', 'Acidity and constipation', 'Keep a two hour gap from other medicines. Ask a doctor first if you have kidney disease.'),
  entry('Simethicone', 'Gas and bloating', 'If the bloating keeps coming back, see a doctor.', 'simeticone', 'activated dimethicone', 'dimethicone'),
  entry('Povidone iodine', 'Cleaning small cuts and wounds, on the skin only', 'Don’t swallow it. Ask a doctor first if you have thyroid trouble.', 'povidone-iodine'),
  entry('Clotrimazole', 'Fungal infections of the skin', 'Check the label for where to use it. See a doctor if it doesn’t get better.'),
  entry('Xylometazoline', 'Blocked nose', 'Don’t use for more than a few days. Check the label for the right age.'),
];

/** Common Indian brand names. Only the exact product: "Pan" is here, "Pan D" is a different medicine. */
const brands: Record<string, string[]> = {
  dolo: ['Paracetamol'],
  calpol: ['Paracetamol'],
  crocin: ['Paracetamol'],
  'crocin advance': ['Paracetamol'],
  brufen: ['Ibuprofen'],
  combiflam: ['Ibuprofen', 'Paracetamol'],
  disprin: ['Aspirin'],
  meftal: ['Mefenamic acid'],
  cetzine: ['Cetirizine'],
  okacet: ['Cetirizine'],
  levocet: ['Levocetirizine'],
  allegra: ['Fexofenadine'],
  avil: ['Pheniramine'],
  pan: ['Pantoprazole'],
  pantocid: ['Pantoprazole'],
  omez: ['Omeprazole'],
  domstal: ['Domperidone'],
  emeset: ['Ondansetron'],
  imodium: ['Loperamide'],
  electral: ['Oral rehydration salts'],
  buscopan: ['Hyoscine butylbromide'],
  duphalac: ['Lactulose'],
  dulcolax: ['Bisacodyl'],
  betadine: ['Povidone iodine'],
  candid: ['Clotrimazole'],
  otrivin: ['Xylometazoline'],
};

const strength = /\d+(\.\d+)?\s*(mcg|µg|mg|gm|g|ml|iu|%)(?![a-z])(\s*(w\/v|w\/w|v\/v))?/g;
/** Words after an ingredient that say which salt or form it is, not what it is. */
const trailing = new Set(('ip bp usp hydrochloride dihydrochloride hcl sodium potassium diethylamine maleate mesylate ' +
  'besylate sesquihydrate monohydrate dihydrate trihydrate hydrobromide tablet tablets capsule capsules syrup ' +
  'suspension drops gel cream ointment solution powder').split(' '));

const find = (text: string) => table.find((e) => e.aliases.includes(text));

/** The ingredient names in a composition line, without amounts, salts or filler. */
function partsOf(text: string) {
  return text
    .toLowerCase()    .replace(/(\d),(\d{3})/g, '$1$2')
    .replace(/^.*?\bcontains?\b\s*:?/, ' ') // "Each tablet contains:"
    .replace(/\b(excipients?|colou?rs?)\b.*$/, ' ')
    .replace(/\(\s*(as [^)]*|ip|bp|usp)\s*\)/g, ' ')
    .replace(strength, ' ')
    .replace(/\/\s*(ml|g|tablet|capsule)\b/g, ' ')
    .replace(/\b(film[- ]coated|enteric[- ]coated|gastro[- ]resistant|dried)\b/g, ' ')
    .split(/\+|&|\/|;|,|\band\b/)
    .map((part) => {
      const words = part.replace(/[().:*]/g, ' ').split(/\s+/).filter(Boolean);
      while (words.length && trailing.has(words[words.length - 1])) words.pop();
      return words.join(' ');
    })
    .filter(Boolean);
}

/** Every ingredient in a composition line, or null if even one of them is not in the table. */
function fromComposition(text: string): Entry[] | null {
  const found = partsOf(text).map(find);
  return found.length && found.every(Boolean) ? [...new Set(found as Entry[])] : null;
}

/** The whole name must be a known brand or ingredient, once strength and form are set aside. */
function fromName(name: string): Entry[] | null {
  const key = name
    .toLowerCase()
    .replace(/(\d),(\d{3})/g, '$1$2')
    .replace(strength, ' ')
    .replace(/-/g, ' ')
    .replace(/\b(\d+(\.\d+)?|tablets?|tab|capsules?|cap|syrup|suspension|drops|ip|bp|usp)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (Object.hasOwn(brands, key)) return brands[key].map((n) => find(n.toLowerCase())!);
  const one = find(key);
  return one ? [one] : null;
}

/**
 * What a saved or half-typed medicine is used for, or null when the table cannot say.
 * A printed ingredient always wins: if it is there and not fully known, the name is not tried.
 */
export function usesOf(m: { name: string; ingredient?: string }): { uses: Use[]; fromName: boolean } | null {
  const ingredient = m.ingredient?.trim();
  const uses = ingredient ? fromComposition(ingredient) : fromName(m.name);
  return uses && { uses, fromName: !ingredient };
}

/** Every ingredient that is known to be in it, table or not, for the "both have X" warning. */
export function ingredientsOf(m: { name: string; ingredient?: string }): string[] {
  const printed = m.ingredient?.trim();
  const parts = printed
    ? partsOf(printed).map((p) => find(p)?.name ?? p[0].toUpperCase() + p.slice(1))
    : (fromName(m.name)?.map((e) => e.name) ?? []);
  return [...new Set(parts)];
}

/** One line for a card: "Fever and pain". A use already covered by a longer one is not repeated. */
export function shortUse(uses: Use[]) {
  const all = [...new Set(uses.map((u) => u.use))];
  const words = (use: string) => use.toLowerCase().match(/[a-z]+/g)!;
  return all
    .filter((use) => !all.some((other) => words(other).length > words(use).length &&
      words(use).every((w) => words(other).includes(w))))
    .join('; ');
}
