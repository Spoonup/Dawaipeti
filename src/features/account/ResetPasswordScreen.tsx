import { router } from 'expo-router';
import { sendPasswordResetEmail } from 'firebase/auth';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { color, type } from '@/core/theme';
import { Button, Field, FooterLink, Icon, Page, RoundButton } from '@/shared/ui';

import { useSubmit } from './useSubmit';
import { emailError } from './validation';

// The emailed link opens Firebase's own "set a new password" page, so the app needs no screen for it.
export function ResetPasswordScreen() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const { busy, error, setError, submit } = useSubmit();

  function send() {
    const invalid = emailError(email);
    if (invalid) return setError(invalid);
    submit(async (a) => {
      await sendPasswordResetEmail(a, email.trim());
      setSent(true);
    });
  }

  const back = () => router.back();
  return (
    <Page heroHeight={sent ? 338 : 318} header={<View style={s.back}><RoundButton icon="back" label="Back" onPress={back} /></View>}
      corner={sent ? { name: 'envelope', height: 220, top: 94 } : { name: 'lock', height: 232, top: 68 }}>
      <Text accessibilityRole="header" style={type.heading}>{sent ? 'Check your email' : 'Forgot your password?'}</Text>
      <Text style={[type.body, { color: color.muted, marginTop: -8 }]}>
        {sent
          ? `If ${email.trim()} has an account, we’ve sent it a reset link.`
          : 'Enter your email and we’ll send you a link to set a new one.'}
      </Text>
      {sent ? (
        <>
          <Button title="Send it again" variant="soft" onPress={send} disabled={busy} />
          {!!error && <Text accessibilityLiveRegion="polite" style={[type.small, { color: color.danger }]}>{error}</Text>}
          <View style={s.note}>
            <Icon name="info" size={20} tint={color.primary} />
            <Text style={[type.small, s.noteText]}>Can’t see it? Check your spam folder.</Text>
          </View>
          <Button title="Back to log in" onPress={back} />
          <FooterLink text="Wrong email?" link="Change it" onPress={() => setSent(false)} />
        </>
      ) : (
        <>
          <Field label="Email" value={email} onChangeText={setEmail} error={error}
            autoCapitalize="none" autoComplete="email" keyboardType="email-address" />
          <Button title="Send reset link" onPress={send} disabled={busy} />
          <FooterLink text="Remembered it?" link="Log in" onPress={back} />
        </>
      )}
    </Page>
  );
}

const s = StyleSheet.create({
  back: { alignSelf: 'flex-start' },
  note: { flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: color.mint, borderRadius: 20,
    paddingHorizontal: 16, paddingVertical: 12 },
  noteText: { flex: 1, color: color.ink },
});
