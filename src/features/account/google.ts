// The native side of Google sign-in. No Firebase here: it only hands back Google's ID token.
import { isRunningInExpoGo } from 'expo';
import { Platform, TurboModuleRegistry } from 'react-native';

const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;

/** Why Google sign-in cannot work here, in plain words. Empty when it can. */
export function googleUnavailable() {
  if (isRunningInExpoGo()) return 'Google sign-in doesn’t work in this test version of the app. Please use your email.';
  if (Platform.OS === 'web' || !webClientId || (Platform.OS === 'ios' && !iosClientId)) {
    return 'Google sign-in isn’t set up yet. Please use your email.';
  }
  return TurboModuleRegistry.get('NitroModules') ? '' : 'Update the app to use Google sign-in.';
}

// Required only when called, after googleUnavailable(): loading it without the native code crashes,
// and Metro reports that even inside a try.
function google() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const lib = require('react-native-nitro-google-signin') as typeof import('react-native-nitro-google-signin');
  lib.GoogleOneTapSignIn.configure({ webClientId: webClientId!, iosClientId });
  return lib.GoogleOneTapSignIn;
}

/** Shows Google's account chooser. Null if the user closes it. */
export async function googleIdToken() {
  const g = google();
  await g.checkPlayServices();
  const res = await g.presentExplicitSignIn();
  return res.data?.idToken ?? null;
}

/** So the next sign-in asks which account again. Never stops a log out. */
export async function googleSignOut() {
  if (googleUnavailable()) return;
  try {
    await google().signOut();
  } catch {}
}
