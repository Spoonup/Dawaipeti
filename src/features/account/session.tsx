import AsyncStorage from '@react-native-async-storage/async-storage';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { createContext, type ReactNode, use, useEffect, useState } from 'react';

import { auth } from '@/core/firebase';

type Session = {
  loading: boolean;
  signedIn: boolean;
  user: User | null;
  onboarded: boolean;
  finishOnboarding: () => void;
  /** Development only, while Firebase is not set up. */
  preview: () => void;
};

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(auth ? undefined : null);
  const [onboarded, setOnboarded] = useState<boolean>();
  const [previewing, setPreviewing] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('onboarded').then(
      (v) => setOnboarded(v === '1'),
      () => setOnboarded(false),
    );
    return auth ? onAuthStateChanged(auth, setUser) : undefined;
  }, []);

  return (
    <SessionContext
      value={{
        loading: user === undefined || onboarded === undefined,
        signedIn: !!user || previewing,
        user: user ?? null,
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
