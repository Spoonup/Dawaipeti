import { Image } from 'expo-image';
import { useRef, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { card, color, type } from '@/core/theme';
import { blankDraft, type Draft, draftErrors, expiryText, parseExpiry, statusOf, toFields } from '@/features/medicines/medicine';
import { MedicineFields } from '@/features/medicines/MedicineFields';
import { StatusPill, UsedFor } from '@/features/medicines/parts';
import { addMedicines } from '@/features/medicines/store';
import { Button, Page, RoundButton } from '@/shared/ui';

export type Item = {
  key: number;
  draft: Draft;
  photoUri?: string;
  unclear?: { name?: boolean; strength?: boolean; ingredient?: boolean; expiry?: boolean; quantity?: boolean };
};

type Props = { found: Item[]; unread: number; onSaved: () => void; onDiscard: () => void };

/** Nothing is stored until the user taps save here. */
export function CheckStep({ found, unread, onSaved, onDiscard }: Props) {
  const [items, setItems] = useState(found);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const nextKey = useRef(found.length);
  // `found` has a photo only when it came from a scan, not from "Type it in".
  const scanned = found.some((i) => i.photoUri);

  const invalid = items.filter((i) => Object.keys(draftErrors(i.draft)).length).length;

  const save = async () => {
    setTried(true);
    if (invalid) return;
    setSaving(true);
    try {
      await addMedicines(items.map((i) => ({ ...toFields(i.draft), photoUri: i.photoUri })));
      onSaved();
    } catch {
      setSaving(false);
      Alert.alert('Not saved', 'Something went wrong. Please try again.');
    }
  };

  const discard = () =>
    Alert.alert('Discard these?', 'Nothing has been saved yet.', [
      { text: 'Keep checking', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: onDiscard },
    ]);

  return (
    <Page sheet={color.bg}
      header={
        <View style={s.header}>
          <RoundButton icon="back" label="Discard" onPress={discard} />
          <Text accessibilityRole="header" style={[type.heading, s.title]}>
            {scanned ? `We found ${found.length === 1 ? '1 medicine' : `${found.length} medicines`}`
              : items.length === 1 ? 'Check this medicine' : `Check ${items.length} medicines`}
          </Text>
        </View>
      }>
      <Text style={type.body}>Compare each one with the label and correct anything wrong.</Text>
      {unread > 0 && (
        <Text style={type.body}>
          {`We couldn’t read ${unread === 1 ? '1 photo' : `${unread} photos`}. Add anything missing by hand.`}
        </Text>
      )}
      {items.map((item) => {
        const expiry = item.draft.noExpiry ? null : parseExpiry(item.draft.expiry);
        const status = statusOf(expiry);
        return (
          <View key={item.key} style={s.card}>
            {item.photoUri && <Image source={{ uri: item.photoUri }} style={s.photo} contentFit="contain" />}
            {(expiry || item.draft.noExpiry) && <StatusPill status={status} />}
            {status === 'expired' && (
              <Text style={[type.body, s.warn]}>
                {`It expired in ${expiryText(expiry)}. Please throw it away.`}
              </Text>
            )}
            <MedicineFields value={item.draft} unclear={item.unclear}
              errors={tried ? draftErrors(item.draft) : undefined}
              onChange={(draft) => setItems(items.map((i) => (i.key === item.key ? { ...i, draft } : i)))} />
            {!!item.draft.name.trim() && <UsedFor medicine={item.draft} />}
            <Button title="Don’t add this one" variant="link"
              onPress={() => setItems(items.filter((i) => i.key !== item.key))} />
          </View>
        );
      })}
      <Button title="Add another by hand" variant="soft"
        onPress={() => setItems([...items, { key: nextKey.current++, draft: blankDraft }])} />
      {tried && invalid > 0 && (
        <Text style={[type.small, { color: color.danger }]}>Some details are missing. Check the fields in red.</Text>
      )}
      <Button title="Save to my peti" disabled={saving || !items.length} onPress={save} />
      <Button title="Discard" variant="link" disabled={saving} onPress={discard} />
    </Page>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  title: { flex: 1, color: color.surface, fontSize: 27, lineHeight: 31 },
  warn: { backgroundColor: color.peach, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10 },
  card: { ...card, padding: 14, gap: 12 },
  photo: { width: '100%', height: 160, borderRadius: 18, backgroundColor: color.mint },
});
