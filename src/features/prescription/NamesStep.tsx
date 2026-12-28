import { Image } from 'expo-image';
import { useRef, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { card, color, type } from '@/core/theme';
import { Button, Field, Page, RoundButton } from '@/shared/ui';

import type { Line } from './compare';

export type NameLine = Line & { key: number; unclear?: boolean };

export const blankLine = (key: number): NameLine => ({ key, name: '', strength: '', quantity: '' });

type Props = {
  lines: NameLine[];
  photos: string[];
  onCompare: (lines: Line[]) => void;
  onDiscard: () => void;
};

/** The user confirms every name before anything is compared. */
export function NamesStep({ lines, photos, onCompare, onDiscard }: Props) {
  const [items, setItems] = useState(lines);
  const [tried, setTried] = useState(false);
  const nextKey = useRef(lines.length);
  const badCount = (q: string) => !/^\d{0,4}$/.test(q);
  const invalid = items.some((i) => !i.name.trim() || badCount(i.quantity));
  const set = (key: number, patch: Partial<NameLine>) =>
    setItems((all) => all.map((i) => (i.key === key ? { ...i, ...patch } : i)));

  const discard = () =>
    Alert.alert('Discard this list?', 'Nothing from it is saved.', [
      { text: 'Keep checking', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: onDiscard },
    ]);

  return (
    <Page sheet={color.bg}
      header={
        <View style={s.header}>
          <RoundButton icon="back" label="Discard" onPress={discard} />
          <Text accessibilityRole="header" style={[type.heading, s.title]}>Is this right?</Text>
        </View>
      }>
      <Text style={type.body}>Check every name against your prescription.</Text>
      {photos.map((uri) => (
        <Image key={uri} source={{ uri }} style={s.photo} contentFit="contain"
          accessibilityLabel="Your prescription" />
      ))}
      {items.map((item) => (
        <View key={item.key} style={[s.card, item.unclear && !item.name && s.unsure]}>
          <Field label="Medicine" value={item.name} onChangeText={(name) => set(item.key, { name })} maxLength={80}
            error={tried && !item.name.trim() ? 'Type the name, or remove this line.' : undefined}
            hint={item.unclear && !item.name ? 'We couldn’t read this name. Check the paper.' : undefined} />
          <Field label="Strength" value={item.strength} onChangeText={(strength) => set(item.key, { strength })}
            placeholder="If written" maxLength={40} />
          <Field label="How many you need" value={item.quantity}
            onChangeText={(quantity) => set(item.key, { quantity })} keyboardType="number-pad" maxLength={4}
            placeholder="If you know" error={badCount(item.quantity) ? 'Use a whole number, or leave it empty.' : undefined} />
          <Button title="Remove this line" variant="link"
            onPress={() => setItems(items.filter((i) => i.key !== item.key))} />
        </View>
      ))}
      <Button title="Add a line" variant="soft" onPress={() => setItems([...items, blankLine(nextKey.current++)])} />
      {tried && invalid && (
        <Text style={[type.small, { color: color.danger }]}>Check the fields in red.</Text>
      )}
      <Button title="Yes, compare" disabled={!items.length}
        onPress={() => {
          setTried(true);
          if (!invalid) onCompare(items.map(({ name, strength, quantity }) => ({ name, strength, quantity })));
        }} />
      <Button title="Discard" variant="link" onPress={discard} />
    </Page>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  title: { flex: 1, color: color.surface },
  photo: { width: '100%', height: 320, borderRadius: 18, backgroundColor: color.mint },
  card: { ...card, padding: 14, gap: 12 },
  unsure: { backgroundColor: color.soonBg },
});
