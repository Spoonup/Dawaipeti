import { router } from 'expo-router';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { useState } from 'react';
import { Text } from 'react-native';

import { auth } from '@/core/firebase';
import { color, type } from '@/core/theme';
import { Button, Checkbox, Field, FooterLink, Logo, Page } from '@/shared/ui';

import { useSession } from './session';
import { useSubmit } from './useSubmit';
import { emailError, newPasswordError } from './validation';

export function SignUpScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adult, setAdult] = useState(false);
  const [consent, setConsent] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [tried, setTried] = useState(false);
  const { busy, error, submit } = useSubmit();
  const { preview } = useSession();

  function create() {
    setTried(true);
    if (emailError(email) || newPasswordError(password) || !adult || !consent || !privacy) return;
    submit((a) => createUserWithEmailAndPassword(a, email.trim(), password));
  }

  return (
    <Page heroHeight={212} header={<Logo />} corner={{ name: 'capsules', height: 170, top: 36 }}>
      <Text accessibilityRole="header" style={type.heading}>Create your account</Text>
      <Field label="Email" value={email} onChangeText={setEmail} error={tried ? emailError(email) : ''}
        autoCapitalize="none" autoComplete="email" keyboardType="email-address" />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password"
        placeholder="At least 8 characters" error={tried ? newPasswordError(password) : ''} />
      <Checkbox label="I am 18 or older." checked={adult} onChange={setAdult} />
      <Checkbox
        label="I understand that Dawaipeti gives suggestions, not medical advice, and I’ll see a doctor for anything serious."
        checked={consent} onChange={setConsent} />
      <Checkbox
        label="I agree that photos I scan are sent to an AI service to be read. My medicine list stays on this phone."
        checked={privacy} onChange={setPrivacy} />
      {tried && (!adult || !consent || !privacy) && (
        <Text style={[type.small, { color: color.danger }]}>Please tick all three boxes to continue.</Text>
      )}
      {!!error && <Text accessibilityLiveRegion="polite" style={[type.small, { color: color.danger }]}>{error}</Text>}
      <Button title="Create account" onPress={create} disabled={busy} />
      {__DEV__ && !auth && <Button title="Preview without an account (dev)" variant="outline" onPress={preview} />}
      <FooterLink text="Already have an account?" link="Log in" onPress={() => router.replace('/log-in')} />
    </Page>
  );
}
