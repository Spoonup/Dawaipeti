import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp } from 'firebase/app';
import * as firebaseAuth from 'firebase/auth';

const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

// Exists only in Firebase's React Native bundle, so its type is missing from the public typings.
const { getReactNativePersistence } = firebaseAuth as unknown as {
  getReactNativePersistence: (storage: typeof AsyncStorage) => firebaseAuth.Persistence;
};

/** null until .env.local holds a Firebase project (see .env.example). */
// Used for login only. Medicines are stored on the phone (features/medicines/store.ts).
export const auth = config.apiKey
  ? firebaseAuth.initializeAuth(initializeApp(config), {
      persistence: getReactNativePersistence(AsyncStorage),
    })
  : null;

/** Proof of who is signed in, for the scan route. Undefined in preview mode. */
export const idToken = async () => auth?.currentUser?.getIdToken();
