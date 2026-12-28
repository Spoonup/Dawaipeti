import AsyncStorage from '@react-native-async-storage/async-storage';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { createContext, type ReactNode, use, useEffect, useState } from 'react';

import { auth } from '@/core/firebase';

import { needsConsent } from './validation';

/** Where this phone remembers that a Google user ticked the sign-up boxes. */
export const consentKey = (uid: string) => `consent:${uid}`;

type Account = { user: User | null; consented: boolean };

async function accountFor(user: User | null): Promise<Account> {
  const ask = !!user && needsConsent(user.providerData.map((p) => p.providerId));
  // If storage cannot be read, ask again rather than let them past.
  const consented = !ask || (await AsyncStorage.getItem(consentKey(user.uid)).catch(() => null)) === '1';
  return { user, consented };
}

type Session = {
  loading: boolean;
  signedIn: boolean;
  user: User | null;
  /** Signed in with Google but not yet through the sign-up ticks. */
  needsConsent: boolean;
  giveConsent: () => void;
  onboarded: boolean;
  finishOnboarding: () => void;
  /** Development only, while Firebase is not set up. */
  preview: () => void;
};

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Account | undefined>(auth ? undefined : { user: null, consented: true });
  const [onboarded, setOnboarded] = useState<boolean>();
  const [previewing, setPreviewing] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('onboarded').then(
      (v) => setOnboarded(v === '1'),
      () => setOnboarded(false),
    );
    return auth ? onAuthStateChanged(auth, (u) => accountFor(u).then(setAccount)) : undefined;
  }, []);

  return (
    <SessionContext
      value={{
        loading: account === undefined || onboarded === undefined,
        signedIn: (!!account?.user && account.consented) || previewing,
        user: account?.user ?? null,
        needsConsent: !!account && !account.consented,
        giveConsent: () => {
          if (!account?.user) return;
          setAccount({ ...account, consented: true });
          AsyncStorage.setItem(consentKey(account.user.uid), '1').catch(() => {});
        },
        onboarded: !!onboarded,
        finishOnboarding: () => {
          setOnboarded(true);
          AsyncStorage.setItem('onboarded', '1').catch(() => {});
        },
        preview: () => setPreviewing(true),
      }}>
      {children}
    </SessionContext>
  );
}

export function useSession() {
  const session = use(SessionContext);
  if (!session) throw new Error('useSession needs SessionProvider');
  return session;
}
