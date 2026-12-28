// Server only: who sent this request? Firebase-specific, so replace this file for Supabase.

/**
 * The signed-in user's id, or null. With no Firebase set up, the dev server lets the app's
 * "Preview without an account" through; a deployed server never does.
 */
export async function userOf(request: Request): Promise<string | null> {
  const key = process.env.EXPO_PUBLIC_FIREBASE_API_KEY;
  if (!key) return process.env.NODE_ENV === 'production' ? null : 'preview';
  const idToken = /^Bearer (.+)$/.exec(request.headers.get('authorization') ?? '')?.[1];
  if (!idToken) return null;
  // Firebase checks the token's signature and age for us.
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${key}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  const body = res?.ok ? await res.json().catch(() => null) : null;
  return body?.users?.[0]?.localId ?? null;
}
