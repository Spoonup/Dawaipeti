// Sets the phone's local notifications to match the saved medicines. No server is involved.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState, Linking, LogBox, Platform } from 'react-native';

import type { Medicine } from '@/features/medicines/medicine';
import { useMedicines } from '@/features/medicines/store';

import { planAlerts, type Reminders } from './plan';

// Expo Go warns that push is missing. Only local notifications are used here.
LogBox.ignoreLogs(['expo-notifications']);
let lib: typeof import('expo-notifications') | null = null;
try {
  // Required here, not imported, so that a failure to load cannot stop the app from starting.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  if (Platform.OS !== 'web') lib = require('expo-notifications');
  // Without this, an alert that arrives while the app is open is not shown at all.
  lib?.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
} catch {
  // The app works without alerts, and Settings says they are not available.
}

/** "ask" means the phone can still show its question; "off" means only phone settings can turn it on. */
export type Permission = 'unknown' | 'on' | 'ask' | 'off' | 'unavailable';

type State = { reminders: Reminders | null; permission: Permission; failed?: boolean };
let state: State = { reminders: null, permission: lib ? 'unknown' : 'unavailable' };
const listeners = new Set<() => void>();
function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

const allOn: Reminders = { before: true, expired: true, low: true };
AsyncStorage.getItem('reminders')
  .then((raw) => set({ reminders: { ...allOn, ...(raw ? JSON.parse(raw) : {}) } }))
  .catch(() => set({ reminders: allOn }));

export function setReminder(key: keyof Reminders, value: boolean) {
  const reminders = { ...(state.reminders ?? allOn), [key]: value };
  set({ reminders });
  AsyncStorage.setItem('reminders', JSON.stringify(reminders)).catch(() => {});
}

export const useReminders = () => useSyncExternalStore(subscribe, () => state);

const toPermission = (p: { granted: boolean; canAskAgain: boolean }): Permission =>
  p.granted ? 'on' : p.canAskAgain ? 'ask' : 'off';

async function readPermission() {
  if (!lib) return 'unavailable';
  // Android 13 and later only shows its question once a channel exists.
  if (Platform.OS === 'android') {
    await lib.setNotificationChannelAsync('expiry', {
      name: 'Medicine reminders',
      importance: lib.AndroidImportance.HIGH,
    });
  }
  return toPermission(await lib.getPermissionsAsync());
}

/** From the button in Settings. */
export async function turnOnAlerts() {
  if (!lib) return;
  if (state.permission === 'off') return Linking.openSettings();
  set({ permission: toPermission(await lib.requestPermissionsAsync()) });
}

async function sync(medicines: Medicine[], reminders: Reminders) {
  if (!lib) return;
  let permission = await readPermission();
  // Asked by itself only once, when there is first something to remind about.
  const wanted = () => planAlerts(medicines, reminders, {}).alerts.length > 0;
  if (permission === 'ask' && wanted() && !(await AsyncStorage.getItem('alertsAsked'))) {
    await AsyncStorage.setItem('alertsAsked', '1');
    permission = toPermission(await lib.requestPermissionsAsync());
  }
  set({ permission });

  // "lowAlerts" is the older name of this memory; kept so low-stock alerts are not repeated.
  const saved = JSON.parse((await AsyncStorage.getItem('lowAlerts')) ?? '{}');
  const { alerts, sentAt } = planAlerts(medicines, reminders, saved);
  const keys = new Set(alerts.map((a) => a.key));
  for (const old of await lib.getAllScheduledNotificationsAsync()) {
    if (!keys.has(old.identifier) && old.identifier !== TEST_ID) await lib.cancelScheduledNotificationAsync(old.identifier);
  }
  if (permission !== 'on') return;
  for (const { key, at, title, body, medicineId } of alerts) {
    if (at.getTime() <= Date.now()) continue;
    // The same identifier replaces the earlier one, so a renamed medicine gets the new name.
    await lib.scheduleNotificationAsync({
      identifier: key,
      content: { title, body, data: { medicineId } },
      trigger: { type: lib.SchedulableTriggerInputTypes.DATE, date: at, channelId: 'expiry' },
    });
  }
  // Saved last, so an alert that could not be set is tried again.
  await AsyncStorage.setItem('lowAlerts', JSON.stringify(sentAt));
}

const TEST_ID = 'test';

/** Development only: sends an alert in 5 seconds and says what the phone has waiting, or why it can't. */
export async function sendTestAlert() {
  if (!lib) return 'Alerts can’t load here. Open the app in Expo Go on a phone.';
  try {
    let permission = await readPermission();
    if (permission === 'ask') permission = toPermission(await lib.requestPermissionsAsync());
    set({ permission });
    if (permission !== 'on') return 'Notifications are turned off for Expo Go. Turn them on in phone settings.';
    if (Platform.OS === 'android') {
      const channel = await lib.getNotificationChannelAsync('expiry');
      if (channel?.importance === lib.AndroidImportance.NONE) {
        return '“Medicine reminders” is turned off for Expo Go. Turn it on in phone settings.';
      }
    }
    await lib.scheduleNotificationAsync({
      identifier: TEST_ID,
      content: { title: 'Test alert', body: 'Medicine reminders work on this phone.' },
      trigger: { type: lib.SchedulableTriggerInputTypes.DATE, date: new Date(Date.now() + 5000), channelId: 'expiry' },
    });
    const waiting = await lib.getAllScheduledNotificationsAsync();
    const times = waiting.flatMap((n) => {
      const id = n.identifier.split(':');
      const at = Number(id[2]);
      return at > Date.now() ? [at] : [];
    });
    const next = times.length ? ` The next is on ${new Date(Math.min(...times)).toLocaleString()}.` : '';
    return `Test sent. It should show in a few seconds. Medicine alerts waiting: ${times.length}.${next}`;
  } catch (e) {
    return `The test failed: ${e instanceof Error ? e.message : 'unknown error'}`;
  }
}

let queue = Promise.resolve();

/** Mounted once at the root. Keeps alerts current and opens the medicine when one is tapped. */
export function Alerts({ signedIn }: { signedIn: boolean }) {
  const { list } = useMedicines();
  const { reminders, permission } = useReminders();
  const [opened, setOpened] = useState(0);

  // Coming back to the app refills the queue and notices a changed permission or timezone.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s === 'active' && setOpened((n) => n + 1));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    // An unreadable or still loading list must not cancel anything.
    if (!reminders || (signedIn && !list)) return;
    queue = queue.then(() => sync(signedIn ? list! : [], reminders)).then(
      () => set({ failed: false }),
      // Not logged: the error could hold a medicine's name. The next change or app open retries.
      () => set({ failed: true }),
    );
  }, [list, reminders, permission, signedIn, opened]);

  useEffect(() => {
    if (!lib || !signedIn) return;
    const open = (response: import('expo-notifications').NotificationResponse | null) => {
      const id = response?.notification.request.content.data?.medicineId;
      if (typeof id !== 'string') return;
      lib.clearLastNotificationResponse();
      router.push({ pathname: '/medicine/[id]', params: { id } });
    };
    open(lib.getLastNotificationResponse());
    const sub = lib.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, [signedIn]);

  return null;
}
