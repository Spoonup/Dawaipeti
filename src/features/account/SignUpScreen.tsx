import { router } from 'expo-router';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { useState } from 'react';
import { Text } from 'react-native';

import { auth } from '@/core/firebase';
import { type } from '@/core/theme';
import { Button, ErrorText, Field, FooterLink, Logo, Page } from '@/shared/ui';

import { Consents, noConsents } from './Consents';
import { GoogleButton, Or } from './GoogleButton';
import { useSession } from './session';
import { useSubmit } from './useSubmit';
import { emailError, newPasswordError } from './validation';

export function SignUpScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [ticked, setTicked] = useState(noConsents);
  const [tried, setTried] = useState(false);
  const { busy, error, submit } = useSubmit();
  const { preview } = useSession();

  function create() {
    setTried(true);
    if (emailError(email) || newPasswordError(password) || ticked.includes(false)) return;
    submit((a) => createUserWithEmailAndPassword(a, email.trim(), password));
  }

  return (
    <Page heroHeight={212} header={<Logo />} corner={{ name: 'capsules', height: 170, top: 36 }}>
      <Text accessibilityRole="header" style={type.heading}>Create your account</Text>
      <GoogleButton />
      <Or />
      <Field label="Email" value={email} onChangeText={setEmail} error={tried ? emailError(email) : ''}
        autoCapitalize="none" autoComplete="email" keyboardType="email-address" />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password"
        placeholder="At least 8 characters" error={tried ? newPasswordError(password) : ''} />
      <Consents ticked={ticked} onChange={setTicked} tried={tried} />
      {!!error && <ErrorText>{error}</ErrorText>}
      <Button title="Create account" onPress={create} disabled={busy} />
      {__DEV__ && !auth && <Button title="Preview without an account (dev)" variant="outline" onPress={preview} />}
      <FooterLink text="Already have an account?" link="Log in" onPress={() => router.replace('/log-in')} />
    </Page>
  );
}
