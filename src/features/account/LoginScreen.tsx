import { router } from 'expo-router';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { color, font, type } from '@/core/theme';
import { Button, Field, FooterLink, Logo, Page } from '@/shared/ui';

import { GoogleButton, Or } from './GoogleButton';
import { useSubmit } from './useSubmit';

export function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { busy, error, submit } = useSubmit();

  return (
    <Page heroHeight={250} header={<Logo />} corner={{ name: 'jar', height: 186, top: 58 }}>
      <Text accessibilityRole="header" style={type.heading}>Welcome back</Text>
      <Text style={[type.body, { color: color.muted, marginTop: -8 }]}>Your peti is just as you left it.</Text>
      <Field label="Email" value={email} onChangeText={setEmail}
        autoCapitalize="none" autoComplete="email" keyboardType="email-address" />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry
        autoComplete="current-password" error={error} />
      <Pressable accessibilityRole="button" style={s.forgot} onPress={() => router.push('/reset-password')}>
        <Text style={s.forgotText}>Forgot password?</Text>
      </Pressable>
      <Button title="Log in" disabled={busy || !email || !password}
        onPress={() => submit((a) => signInWithEmailAndPassword(a, email.trim(), password))} />
      <Or />
      <GoogleButton />
      <FooterLink text="New here?" link="Create an account" onPress={() => router.replace('/sign-up')} />
    </Page>
  );
}

const s = StyleSheet.create({
  forgot: { alignSelf: 'flex-end', minHeight: 44, justifyContent: 'center', marginVertical: -8 },
  forgotText: { fontFamily: font.semibold, fontSize: 17, color: color.primary },
});
