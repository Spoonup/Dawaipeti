import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { card, color, font, type } from '@/core/theme';
import { Art, Button, Page, RoundButton, SwitchRow } from '@/shared/ui';

import { type Draft, draftErrors, expiryText, isLow, LOW_STOCK, statusOf, toDraft, toFields } from './medicine';
import { MedicineFields } from './MedicineFields';
import { StatusPill, UsedFor } from './parts';
import { photoUri, removeMedicine, updateMedicine, useMedicines } from './store';

export function MedicineScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { list } = useMedicines();
  const m = list?.find((x) => x.id === id);
  const [draft, setDraft] = useState<Draft>();
  const [errors, setErrors] = useState<ReturnType<typeof draftErrors>>({});
  const insets = useSafeAreaInsets();

  const back = (label: string, onPress: () => void, light?: boolean) => (
    <View style={s.back}><RoundButton icon="back" label={label} onPress={onPress} light={light} /></View>
  );
  // An old alert can point at a medicine that has since been removed.
  if (!m) {
    return (
      <Page header={back('Back', () => router.back())}>
        {list && <Text style={type.body}>This medicine is no longer in your peti.</Text>}
      </Page>
    );
  }

  const keep = (on: boolean) =>
    updateMedicine(m.id, { keep: on }).catch(() => Alert.alert('Not saved', 'Something went wrong. Please try again.'));

  const save = async () => {
    const found = draftErrors(draft!);
    setErrors(found);
    if (Object.keys(found).length) return;
    try {
      await updateMedicine(m.id, toFields(draft!));
      setDraft(undefined);
    } catch {
      Alert.alert('Not saved', 'Something went wrong. Please try again.');
    }
  };

  const confirmRemove = () =>
    Alert.alert(`Remove ${m.name}?`, 'It will be deleted from this phone, with its photo.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () =>
          removeMedicine(m.id).then(
            () => router.back(),
            () => Alert.alert('Not removed', 'Something went wrong. Please try again.'),
          ),
      },
    ]);

  if (draft) {
    const cancel = () => setDraft(undefined);
    return (
      <Page sheet={color.bg}
        header={
          <View style={s.row}>
            {back('Cancel', cancel)}
            <Text accessibilityRole="header" style={[type.heading, s.onDark]}>Edit medicine</Text>
          </View>
        }>
        <MedicineFields value={draft} onChange={setDraft} errors={errors} />
        <Button title="Save changes" onPress={save} />
        <Button title="Cancel" variant="link" onPress={cancel} />
      </Page>
    );
  }

  const status = statusOf(m.expiry);
  const facts = [
    [m.quantity === null ? 'Not known' : String(m.quantity), 'left'],
    [m.expiry ? expiryText(m.expiry).replace(/^(\w{3})\w*/, '$1') : 'Not known', 'expiry'],
    ...(m.strength ? [[m.strength, 'strength']] : []),
    ...(m.person ? [[m.person, 'only for']] : []),
  ];
  return (
    <Page tone="aqua" centered heroHeight={318}
      header={
        <>
          {m.photo ? (
            <Image source={{ uri: photoUri(m.photo) }} style={s.photo} contentFit="contain"
              accessibilityLabel={`Photo of ${m.name}`} />
          ) : (
            <Art name={status === 'expired' ? 'stripPeach' : 'stripCoralPills'} height={220} style={s.tilt} />
          )}
          <View style={[s.floating, { top: insets.top + 10 }]}>{back('Back', () => router.back(), true)}</View>
        </>
      }>
      <View style={s.title}>
        <Text accessibilityRole="header" style={[type.hero, s.name]}>{m.name}</Text>
        <StatusPill status={status} />
      </View>
      <View style={s.facts}>
        {facts.map(([value, label]) => (
          <View key={label} style={s.fact}>
            <Text style={s.factValue}>{value}</Text>
            <Text style={type.small}>{label}</Text>
          </View>
        ))}
      </View>
      {status === 'expired' && <Text style={[type.body, s.warn]}>Don’t take this. Please throw it away.</Text>}
      {status === 'none' && <Text style={[type.body, s.warn]}>Ask a pharmacist before using it.</Text>}
      <View style={s.keep}>
        <SwitchRow icon="heart" title="Always keep at home" text="Get early alerts" value={!!m.keep} onChange={keep} />
        {isLow(m) && (
          <Text style={[type.body, s.warn]}>
            {m.quantity ? `Only ${m.quantity} left. Time to get more.` : 'None left. Time to get more.'}
          </Text>
        )}
        {m.keep && m.quantity === null && (
          <Text style={type.small}>{`Tap Edit and add how many are left, to be told when ${LOW_STOCK} remain.`}</Text>
        )}
      </View>
      <UsedFor medicine={m} />
      <Text style={type.small}>
        {m.person ? `Take only as ${m.person}’s doctor advised.` : 'Take only as a doctor advised.'} In an emergency, call 112.
      </Text>
      <View style={s.bottom}>
        {m.keep && (status === 'soon' || status === 'expired' || isLow(m)) && (
          <>
            <Text style={type.small}>Replaced it? Scan the new strip.</Text>
            <Button title="Scan new strip" variant="accent" icon="camera" onPress={() => router.navigate('/scan')} />
          </>
        )}
        {status !== 'expired' && m.quantity !== 0 && (
          <Button title="I took one" onPress={() => router.push({ pathname: '/update', params: { id: m.id } })} />
        )}
        <View style={s.actions}>
          <View style={s.fill}><Button title="Remove" variant="soft" onPress={confirmRemove} /></View>
          <View style={s.fill}><Button title="Edit" variant="soft" onPress={() => { setErrors({}); setDraft(toDraft(m)); }} /></View>
        </View>
      </View>
    </Page>
  );
}

const s = StyleSheet.create({
  back: { alignSelf: 'flex-start' },
  floating: { position: 'absolute', left: 20 },
  // Starts below the back button.
  photo: { width: '100%', height: 200, marginTop: 46 },
  tilt: { transform: [{ rotate: '16deg' }] },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  fill: { flex: 1 },
  onDark: { color: color.surface },
  // A long name takes the whole line and the pill moves below it.
  title: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  name: { flexShrink: 1 },
  // Boxes are as wide as their value, so a long strength wraps to a new row instead of splitting.
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  fact: { flexGrow: 1, minWidth: 90, backgroundColor: color.mint, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 12 },
  factValue: { fontFamily: font.semibold, fontSize: 21, color: color.ink },
  warn: { backgroundColor: color.peach, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10 },
  keep: { ...card, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, gap: 6 },
  bottom: { marginTop: 'auto', gap: 10 },
  actions: { flexDirection: 'row', gap: 10 },
});
