import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { deleteUser, EmailAuthProvider, GoogleAuthProvider, reauthenticateWithCredential, signOut } from 'firebase/auth';
import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { card, color, font, type } from '@/core/theme';
import { sendTestAlert, setReminder, turnOnAlerts, useReminders } from '@/features/alerts/alerts';
import { clearMedicines } from '@/features/medicines/store';
import { BackHeader, Button, ErrorText, Field, Page, SwitchRow } from '@/shared/ui';

import { googleIdToken, googleSignOut, googleUnavailable } from './google';
import { consentKey, useSession } from './session';
import { untilDone } from './untilDone';
import { useSubmit } from './useSubmit';

const askToClearAgain = () =>
  new Promise<void>((again) =>
    Alert.alert('Your medicines are still on this phone',
      'Your account was deleted, but we couldn’t remove the medicines and photos. Please try again.',
      [{ text: 'Try again', onPress: () => again() }], { cancelable: false }));

export function SettingsScreen() {
  const { user } = useSession();
  const [password, setPassword] = useState('');
  const { busy, error, setError, submit } = useSubmit();
  // Google accounts have no password, so they confirm by choosing their Google account again.
  const google = !!user && !user.providerData.some((p) => p.providerId === 'password');

  // Medicines and photos live on this phone only, so they are wiped here once the account is gone.
  function remove() {
    const reason = google ? googleUnavailable() : '';
    if (reason) return setError(reason);
    submit(async () => {
      if (!user?.email) return;
      let credential;
      if (google) {
        const token = await googleIdToken();
        if (!token) return;
        credential = GoogleAuthProvider.credential(token);
      } else {
        credential = EmailAuthProvider.credential(user.email, password);
      }
      await reauthenticateWithCredential(user, credential);
      await deleteUser(user);
      // The account is gone and this screen with it, so a failure here needs an alert, not `error`.
      await untilDone(clearMedicines, askToClearAgain);
      await googleSignOut();
      await AsyncStorage.removeItem(consentKey(user.uid)).catch(() => {});
    });
  }

  const confirmDelete = () =>
    Alert.alert('Delete your account?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: remove },
    ]);

  const header = (
    <>
      <BackHeader title="Settings" onBack={() => router.back()} />
      <View style={s.row}>
        <View style={s.avatar}>
          <Text style={s.initial}>{(user?.email ?? 'D')[0].toUpperCase()}</Text>
        </View>
        <Text style={[type.body, s.onDark, s.fill]}>{user?.email ?? 'Preview mode, no account'}</Text>
      </View>
    </>
  );

  return (
    <Page heroHeight={232} header={header} sheet={color.bg}>
      <Reminders />
      <Button title="Log out" variant="outline" disabled={busy} onPress={() => submit(async (a) => {
        await googleSignOut();
        await signOut(a);
      })} />
      <View style={s.card}>
        {google ? (
          <>
            <Text style={type.body}>To delete your account, you’ll choose your Google account once more.</Text>
            {!!error && <ErrorText>{error}</ErrorText>}
          </>
        ) : (
          <Field label="Password, to delete your account" value={password} onChangeText={setPassword}
            secureTextEntry autoComplete="current-password" error={error} />
        )}
        <Button title="Delete my account" variant="danger" disabled={busy || (!google && !password)}
          onPress={confirmDelete} />
      </View>
    </Page>
  );
}

function Reminders() {
  const { reminders, permission, failed } = useReminders();
  const [test, setTest] = useState('');
  return (
    <>
      <Text accessibilityRole="header" style={type.title}>Remind me</Text>
      {permission === 'unavailable' && <Text style={type.body}>Alerts don’t work here.</Text>}
      {failed && <Text style={type.body}>We couldn’t set your reminders. Close the app and open it again.</Text>}
      {(permission === 'ask' || permission === 'off') && (
        <View style={s.card}>
          <Text style={type.body}>Alerts are not allowed on this phone, so you won’t be reminded.</Text>
          <Button title={permission === 'ask' ? 'Allow alerts' : 'Open phone settings'} onPress={turnOnAlerts} />
        </View>
      )}
      {reminders && (
        <View style={s.card}>
          <SwitchRow title="Before a medicine expires" text="30 days before. Must-haves also 60 days before."
            value={reminders.before} onChange={(v) => setReminder('before', v)} />
          <SwitchRow title="When it has expired" text="After its month ends"
            value={reminders.expired} onChange={(v) => setReminder('expired', v)} />
          <SwitchRow title="When a must-have runs low" text="3 or fewer left"
            value={reminders.low} onChange={(v) => setReminder('low', v)} />
        </View>
      )}
      {__DEV__ && (
        <View style={s.card}>
          <Button title="Send a test alert (dev)" variant="soft" onPress={() => sendTestAlert().then(setTest)} />
          {!!test && <Text accessibilityLiveRegion="polite" style={type.small}>{test}</Text>}
        </View>
      )}
    </>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  fill: { flex: 1 },
  onDark: { color: color.surface },
  avatar: { width: 62, height: 62, borderRadius: 31, backgroundColor: color.accent, alignItems: 'center',
    justifyContent: 'center' },
  initial: { fontFamily: font.semibold, fontSize: 27, color: color.ink },
  card: { ...card, padding: 16, gap: 8 },
});
