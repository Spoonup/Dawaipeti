import { Image } from 'expo-image';
import { GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { color, type } from '@/core/theme';
import { ErrorText } from '@/shared/ui';

import { googleIdToken, googleUnavailable } from './google';
import { useSubmit } from './useSubmit';

/**
 * "Continue with Google". The fill, border, text colour, font and "G" are Google's light button
 * (developers.google.com/identity/branding-guidelines); the pill shape matches the app's buttons.
 */
export function GoogleButton() {
  const { busy, error, setError, submit } = useSubmit();

  function press() {
    const reason = googleUnavailable();
    if (reason) return setError(reason);
    submit(async (a) => {
      const token = await googleIdToken();
      if (token) await signInWithCredential(a, GoogleAuthProvider.credential(token));
    });
  }

  return (
    <View style={s.wrap}>
      <Pressable accessibilityRole="button" disabled={busy} onPress={press}
        style={({ pressed }) => [s.button, (pressed || busy) && s.dim]}>
        <Image source={require('../../../assets/art/google-g.svg')} style={s.g} />
        <Text style={s.text}>Continue with Google</Text>
      </Pressable>
      {!!error && <ErrorText>{error}</ErrorText>}
    </View>
  );
}

export function Or() {
  return (
    <View style={s.or}>
      <View style={s.line} />
      <Text style={type.small}>or</Text>
      <View style={s.line} />
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { gap: 6 },
  button: { minHeight: 56, borderRadius: 28, paddingHorizontal: 12, flexDirection: 'row', gap: 10,
    alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#747775' },
  g: { width: 20, height: 20 },
  text: { fontFamily: 'GoogleSans_500Medium', fontSize: 16, color: '#1F1F1F' },
  dim: { opacity: 0.6 },
  or: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  line: { flex: 1, height: 1, backgroundColor: color.line },
});
