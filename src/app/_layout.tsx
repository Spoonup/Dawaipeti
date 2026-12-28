import { AnekLatin_400Regular, AnekLatin_500Medium, AnekLatin_600SemiBold, useFonts } from '@expo-google-fonts/anek-latin';
import { GoogleSans_500Medium } from '@expo-google-fonts/google-sans/500Medium';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { SessionProvider, useSession } from '@/features/account/session';
import { Alerts } from '@/features/alerts/alerts';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <SessionProvider>
      <Navigator />
    </SessionProvider>
  );
}

function Navigator() {
  const { loading, signedIn, needsConsent, onboarded } = useSession();
  const [fontsLoaded, fontError] = useFonts({
    AnekLatin_400Regular, AnekLatin_500Medium, AnekLatin_600SemiBold, GoogleSans_500Medium,
  });
  const ready = !loading && (fontsLoaded || !!fontError);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <>
      {/* Screens with a teal top switch this to light while they show. */}
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="medicine/[id]" />
          <Stack.Screen name="update" />
        </Stack.Protected>
        <Stack.Protected guard={needsConsent}>
          <Stack.Screen name="consent" />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn && !needsConsent && !onboarded}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn && !needsConsent && onboarded}>
          <Stack.Screen name="sign-up" />
          <Stack.Screen name="log-in" />
          <Stack.Screen name="reset-password" />
        </Stack.Protected>
      </Stack>
      <Alerts signedIn={signedIn} />
    </>
  );
}
