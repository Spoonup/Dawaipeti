// Pure checks for both directions of a scan (no imports), so `node --test` can run them.

export const MAX_PHOTOS = 10;
export const MAX_PHOTO_CHARS = 2_000_000;
export const MAX_BODY_CHARS = 8_000_000;

const fields = ['name', 'strength', 'ingredient', 'expiry', 'quantity'] as const;

export type Reading = {
  name: string;
  strength: string;
  ingredient: string;
  /** "YYYY-MM" or "" */
  expiry: string;
  quantity: number | null;
  sure: Record<(typeof fields)[number], boolean>;
  /** Which photos show this medicine, from 0. */
  photos: number[];
};

/** The app's request body: {"images": [base64 JPEG, ...]}. null if it is anything else. */
export function parseRequest(body: string): string[] | null {
  if (body.length > MAX_BODY_CHARS) return null;
  try {
    const { images } = JSON.parse(body);
    const ok =
      Array.isArray(images) && images.length >= 1 && images.length <= MAX_PHOTOS &&
      images.every((i) => typeof i === 'string' && i.length <= MAX_PHOTO_CHARS &&
        i.startsWith('/9j/') && /^[A-Za-z0-9+/]+={0,2}$/.test(i));
    return ok ? images : null;
  } catch {
    return null;
  }
}

const text = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(/[\p{Cc}\s]+/gu, ' ').trim().slice(0, max) : '';

/** The "medicines" list in the model's answer, or null if it is not the shape we asked for. */
function listIn(content: string): unknown[] | null {
  let list: unknown;
  // Free models often wrap the JSON in thinking, a code fence or a sentence.
  const answer = content.replace(/<think>[\s\S]*?<\/think>/g, '');
  const end = answer.lastIndexOf('}') + 1;
  for (let at = answer.indexOf('{'); at >= 0 && at < end && !Array.isArray(list); at = answer.indexOf('{', at + 1)) {
    try {
      list = JSON.parse(answer.slice(at, end)).medicines;
    } catch {
      // not the start of the object; try the next brace
    }
  }
  return Array.isArray(list) ? list : null;
}

const count = (q: unknown) => (typeof q === 'number' && Number.isInteger(q) && q >= 0 && q <= 9999 ? q : null);

/**
 * The model's answer. Never trusted: anything unsure or malformed comes back empty.
 * null means the answer was not the shape we asked for.
 */
export function parseReading(content: string, photoCount: number): Reading[] | null {
  const list = listIn(content);
  if (!list) return null;

  return list.slice(0, 30).flatMap((raw) => {
    const m = (raw ?? {}) as Record<string, unknown>;
    const sureOf = (m.sure ?? {}) as Record<string, unknown>;
    const expiry = text(m.expiry, 7);
    const value = {
      name: text(m.name, 80),
      strength: text(m.strength, 40),
      ingredient: text(m.ingredient, 200),
      expiry: /^20\d{2}-(0[1-9]|1[0-2])$/.test(expiry) ? expiry : '',
      quantity: count(m.quantity),
    };
    const sure = { name: false, strength: false, ingredient: false, expiry: false, quantity: false };
    for (const f of fields) {
      sure[f] = sureOf[f] === true && value[f] !== '' && value[f] !== null;
    }
    if (!fields.some((f) => sure[f])) return [];
    const photos = Array.isArray(m.photos) ? m.photos : [];
    return [{
      name: sure.name ? value.name : '',
      strength: sure.strength ? value.strength : '',
      ingredient: sure.ingredient ? value.ingredient : '',
      expiry: sure.expiry ? value.expiry : '',
      quantity: sure.quantity ? value.quantity : null,
      sure,
      // The model numbers photos from 1.
      photos: photos.filter((n): n is number => Number.isInteger(n) && n >= 1 && n <= photoCount).map((n) => n - 1),
    }];
  });
}

export type PrescriptionLine = {
  name: string;
  strength: string;
  quantity: number | null;
  sure: { name: boolean };
};

/** Every line is kept, even an unreadable one, so the user can fill it in from the paper. */
export function parsePrescription(content: string): PrescriptionLine[] | null {
  return listIn(content)?.slice(0, 30).map((raw) => {
    const m = (raw ?? {}) as Record<string, unknown>;
    const sureOf = (m.sure ?? {}) as Record<string, unknown>;
    const name = sureOf.name === true ? text(m.name, 80) : '';
    return {
      name,
      strength: sureOf.strength === true ? text(m.strength, 40) : '',
      quantity: sureOf.quantity === true ? count(m.quantity) : null,
      sure: { name: !!name },
    };
  }) ?? null;
}

/** Why the AI service said no, as a code the app has a message for. */
export function aiError(status: number, message = '') {
  if (status === 401) return 'bad_key';
  // OpenRouter: 402 is an empty balance, "key limit" is the key's own spending cap.
  if (status === 402 || /insufficient credits|key limit/i.test(message)) return 'no_credit';
  if (status === 429) return 'rate_limit';
  if (/data policy|privacy/i.test(message)) return 'data_policy';
  return 'ai_error';
}
