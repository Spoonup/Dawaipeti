import { type Auth } from 'firebase/auth';
import { useState } from 'react';

import { auth } from '@/core/firebase';

import { authErrorMessage } from './validation';

/** Runs one Firebase call at a time and turns failures into plain words. */
export function useSubmit() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(action: (auth: Auth) => Promise<unknown>) {
    if (!auth) return setError('Firebase isn’t set up yet. See .env.example.');
    setBusy(true);
    setError('');
    try {
      await action(auth);
    } catch (e) {
      setError(authErrorMessage((e as { code?: string }).code ?? ''));
    } finally {
      setBusy(false);
    }
  }

  return { busy, error, setError, submit };
}
