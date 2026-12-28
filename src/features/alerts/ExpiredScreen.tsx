import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Alert, AppState, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { card, color, font, TAB_BAR_SPACE, type } from '@/core/theme';
import { expiryText, type Medicine, soonText, statusOf } from '@/features/medicines/medicine';
import { StatusPill, Thumb } from '@/features/medicines/parts';
import { removeMedicine, useMedicines } from '@/features/medicines/store';
import { shortUse, usesOf } from '@/features/medicines/uses';
import { Button, EmptyState, Page } from '@/shared/ui';

import { useReminders } from './alerts';

const UNDO_MS = 6000;

/**
 * "I've thrown it away" only hides the medicine; it is deleted, with its photo, when the time to
 * undo is over or the app is left. Closing the app first keeps it, which is the safe way to fail.
 */
function useThrowAway() {
  const [pending, setPending] = useState<string>();

  useEffect(() => {
    if (!pending) return;
    let done = false;
    const remove = () => {
      if (done) return;
      done = true;
      removeMedicine(pending)
        .catch(() => Alert.alert('Not removed', 'Something went wrong. Please try again.'))
        .finally(() => setPending((p) => (p === pending ? undefined : p)));
    };
    const timer = setTimeout(remove, UNDO_MS);
    const sub = AppState.addEventListener('change', (s) => s === 'background' && remove());
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [pending]);

  return {
    pending,
    throwAway: (id: string) => {
      // A second one confirms the first.
      if (pending) removeMedicine(pending).catch(() => {});
      setPending(id);
    },
    undo: () => setPending(undefined),
  };
}

export function ExpiredScreen() {
  const { list, failed } = useMedicines();
  const { permission, reminders } = useReminders();
  const { pending, throwAway, undo } = useThrowAway();
  const shown = list?.filter((m) => m.id !== pending) ?? [];
  const expired = shown.filter((m) => statusOf(m.expiry) === 'expired');
  const soon = shown.filter((m) => statusOf(m.expiry) === 'soon')
    .sort((a, b) => a.expiry!.localeCompare(b.expiry!));

  if (!expired.length && !soon.length && !pending) {
    // Undated medicines are not expired, but they are not known to be fine either.
    const undated = list?.some((m) => !m.expiry);
    // Only promise an alert if one can really arrive.
    const willTell = permission === 'on' && reminders?.expired;
    return (
      <AllClear
        title={failed ? 'We couldn’t open your medicines' : list ? 'Nothing has expired' : ''}
        text={failed ? 'Close the app and try again.'
          : !list ? ''
            : undated ? 'Some medicines have no expiry date. Ask a pharmacist before using those.'
              : `Everything in your peti is good to use.${willTell ? ' We’ll tell you when that changes.' : ''}`}
      />
    );
  }

  return (
    <Page tone="coral" heroHeight={236} corner={{ name: 'bin', height: 150, top: 60 }} sheet={color.bg} tabs
      header={
        <View style={s.header}>
          <Text accessibilityRole="header" style={type.hero}>Expired</Text>
          <Text style={type.body}>
            {!expired.length ? 'Nothing has expired.'
              : expired.length === 1 ? 'Don’t take this. Please throw it away.' : 'Don’t take these. Please throw them away.'}
          </Text>
        </View>
      }>
      {pending && (
        <View style={[s.card, s.undo]} accessibilityLiveRegion="polite">
          <Text style={type.title}>Thrown away</Text>
          <Button title="Undo" variant="soft" onPress={undo} />
        </View>
      )}
      {expired.map((m) => (
        <View key={m.id} style={[s.card, s.expired]}>
          <Row medicine={m} height={104} text={m.quantity === null ? '' : `${m.quantity} left`}
            pill={<StatusPill status="expired" text={expiryText(m.expiry)} />} />
          <Button title="I’ve thrown it away" onPress={() => throwAway(m.id)} />
        </View>
      ))}
      {expired.length > 0 && <Text style={type.small}>Ask your pharmacist how to dispose of medicines safely.</Text>}
      {soon.length > 0 && (
        <>
          <Text accessibilityRole="header" style={type.title}>Expiring soon</Text>
          <View style={[s.card, s.soon]}>
            {soon.map((m) => {
              const found = usesOf(m);
              return (
                <Row key={m.id} medicine={m} height={68} text={found ? shortUse(found.uses) : m.strength}
                  pill={<StatusPill status="soon" text={soonText(m.expiry!)} />} />
              );
            })}
          </View>
        </>
      )}
    </Page>
  );
}

function Row({ medicine: m, height, text, pill }: {
  medicine: Medicine;
  height: number;
  text: string;
  pill: React.ReactNode;
}) {
  return (
    <Pressable accessibilityRole="button" style={s.row}
      onPress={() => router.push({ pathname: '/medicine/[id]', params: { id: m.id } })}>
      <View style={{ width: height }}><Thumb medicine={m} height={height} /></View>
      <View style={s.details}>
        <Text numberOfLines={3} style={s.name}>{m.name}</Text>
        {!!text && <Text numberOfLines={2} style={type.small}>{text}</Text>}
        {pill}
      </View>
    </Pressable>
  );
}

function AllClear({ title, text }: { title: string; text: string }) {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  return (
    <View style={s.screen}>
      {focused && <StatusBar style="light" />}
      <View style={s.circle} />
      <ScrollView contentContainerStyle={[s.content, { paddingTop: insets.top, paddingBottom: insets.bottom + TAB_BAR_SPACE }]}>
        {!!title && <EmptyState onDark art="boxCoral" height={270} title={title} text={text} />}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  // Leaves room for the bin on the right.
  header: { gap: 6, maxWidth: '55%' },
  card: { ...card, padding: 12 },
  undo: { gap: 10 },
  expired: { gap: 14 },
  soon: { gap: 12 },
  row: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  details: { flex: 1, gap: 5 },
  name: { fontFamily: font.semibold, fontSize: 21, color: color.ink },
  screen: { flex: 1, backgroundColor: color.primary, overflow: 'hidden' },
  circle: { position: 'absolute', alignSelf: 'center', top: 70, width: 480, height: 480, borderRadius: 240,
    backgroundColor: color.primaryLight },
  content: { flexGrow: 1, paddingHorizontal: 30 },
});
