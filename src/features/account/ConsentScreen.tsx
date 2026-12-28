import { signOut } from 'firebase/auth';
import { useState } from 'react';
import { Text } from 'react-native';

import { color, type } from '@/core/theme';
import { Button, ErrorText, FooterLink, Logo, Page } from '@/shared/ui';

import { Consents, noConsents } from './Consents';
import { googleSignOut } from './google';
import { useSession } from './session';
import { useSubmit } from './useSubmit';

/** Shown once after a first Google sign-in, before anything else in the app. */
export function ConsentScreen() {
  const { user, giveConsent } = useSession();
  const [ticked, setTicked] = useState(noConsents);
  const [tried, setTried] = useState(false);
  const { error, submit } = useSubmit();

  function agree() {
    setTried(true);
    if (!ticked.includes(false)) giveConsent();
  }

  return (
    <Page heroHeight={212} header={<Logo />} corner={{ name: 'capsules', height: 170, top: 36 }}>
      <Text accessibilityRole="header" style={type.heading}>One more step</Text>
      <Text style={[type.body, { color: color.muted, marginTop: -8 }]}>
        Tick these to start using Dawaipeti as {user?.email}.
      </Text>
      <Consents ticked={ticked} onChange={setTicked} tried={tried} />
      {!!error && <ErrorText>{error}</ErrorText>}
      <Button title="Continue" onPress={agree} />
      <FooterLink text="Not now?" link="Log out"
        onPress={() => submit(async (a) => {
          await googleSignOut();
          await signOut(a);
        })} />
    </Page>
  );
}
