// Daily and monthly photo limits for the AI (MVP plan, "Scan limits"). No imports, for `node --test`.

// ponytail: counted in the server's memory, so a restart starts again and two servers count apart.
// Keep the counts in the database when this is deployed.
const used = new Map<string, number>();

const num = (value: string | undefined, standard: number) => (value ? Number(value) : standard);

/**
 * Counts the photos and returns how to give them back, or says which limit stops them.
 * `app` is the whole app's daily budget cap.
 */
export function takePhotos(user: string, photos: number, now = new Date()) {
  // Days and months are India's, whatever the server's clock says.
  const day = new Date(now.getTime() + 5.5 * 3_600_000).toISOString().slice(0, 10);
  const counts = [
    ['limit_app', `${day} app`, num(process.env.SCAN_APP_DAILY_PHOTOS, 500)],
    ['limit_day', `${day} ${user}`, num(process.env.SCAN_DAILY_PHOTOS, 60)],
    ['limit_month', `${day.slice(0, 7)} ${user}`, num(process.env.SCAN_MONTHLY_PHOTOS, 300)],
  ] as const;
  const full = counts.find(([, key, most]) => (used.get(key) ?? 0) + photos > most);
  if (full) return { full: full[0] };
  const add = (n: number) => counts.forEach(([, key]) => used.set(key, (used.get(key) ?? 0) + n));
  add(photos);
  return { refund: () => add(-photos) };
}
