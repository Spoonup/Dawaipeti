import { Alert, Share, StyleSheet, Text, View } from 'react-native';

import { card, color, font, type } from '@/core/theme';
import { soonText } from '@/features/medicines/medicine';
import { StatusPill, Thumb } from '@/features/medicines/parts';
import { useMedicines } from '@/features/medicines/store';
import { Art, Button, Page, RoundButton } from '@/shared/ui';

import { amountText, compare, type Line, type Row, shareText } from './compare';

type Props = { lines: Line[]; onBack: () => void; onAgain: () => void; onDone: () => void };

export function ResultStep({ lines, onBack, onAgain, onDone }: Props) {
  const { list, failed } = useMedicines();
  // Without the saved list everything would look like "to buy", so nothing is shown.
  const result = list && compare(lines, list);

  const share = () =>
    Share.share({ message: shareText(result!) }).catch(() => Alert.alert('Not shared', 'Please try again.'));

  const rows = (title: string, items: Row[], buying: boolean) =>
    !!items.length && (
      <>
        <Text accessibilityRole="header" style={type.title}>{title}</Text>
        <View style={s.card}>
          {items.map((r, i) => (
            <View key={i} style={s.row}>
              <View style={s.thumb}>
                {r.medicine ? <Thumb medicine={r.medicine} height={64} /> : <Art name="stripPeach" height={56} />}
              </View>
              <View style={s.details}>
                <Text style={s.name}>{[r.name, r.strength].filter(Boolean).join(' ')}</Text>
                <Text style={type.small}>{amountText(r)}</Text>
                {!!r.note && <Text style={type.small}>{r.note}</Text>}
                {!!r.medicine?.person && <Text style={type.small}>{`Yours at home is prescribed for ${r.medicine.person}.`}</Text>}
                {r.soon ? <StatusPill status="soon" text={soonText(r.soon)} />
                  : !buying && r.need !== null && r.have !== null && <StatusPill status="ok" text="Enough" />}
                {buying && <Text style={s.buy}>{r.buy === null ? 'Buy' : `Buy ${r.buy}`}</Text>}
              </View>
            </View>
          ))}
        </View>
      </>
    );

  return (
    <Page sheet={color.bg} heroHeight={150}
      header={
        <>
          <View style={s.back}><RoundButton icon="back" label="Back to the names" onPress={onBack} /></View>
          <Text accessibilityRole="header" style={[type.hero, s.onDark]}>
            {result ? `${result.toBuy.length} to buy, ${result.atHome.length} at home` : 'Your prescription'}
          </Text>
        </>
      }>
      {failed && <Text style={type.body}>We couldn’t open your medicines. Close the app and try again.</Text>}
      {result && (
        <>
          {rows('Buy', result.toBuy, true)}
          {rows('Already at home', result.atHome, false)}
          <Text style={type.small}>Show this to your pharmacist, who can confirm the names and strengths.</Text>
          <Button title="Share list" onPress={share} />
        </>
      )}
      <Button title="Scan another" variant="soft" onPress={onAgain} />
      <Button title="Done" variant="link" onPress={onDone} />
    </Page>
  );
}

const s = StyleSheet.create({
  back: { alignSelf: 'flex-start' },
  onDark: { color: color.surface },
  card: { ...card, padding: 12, gap: 14 },
  row: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  thumb: { width: 64, alignItems: 'center' },
  details: { flex: 1, gap: 4 },
  name: { fontFamily: font.semibold, fontSize: 19, color: color.ink },
  buy: { fontFamily: font.semibold, fontSize: 17, color: color.ink },
});
