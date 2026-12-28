import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { card, color, font, type } from '@/core/theme';
import { statusOf } from '@/features/medicines/medicine';
import { StatusPill, Thumb } from '@/features/medicines/parts';
import { useMedicines } from '@/features/medicines/store';
import { ingredientsOf } from '@/features/medicines/uses';
import { Button, Chips, EmptyState, Icon, Page } from '@/shared/ui';

import { findMedicines, isEmergency, sharedIngredients } from './match';

// The symptom search switch. On while testing in Expo Go, off in a store build, until a pharmacist
// and a regulatory adviser agree (MVP plan, "Regulation").
const SYMPTOM_SEARCH = __DEV__;

const chips = ['Headache', 'Acidity', 'Chest pain'].map((c): [string, string] => [c, c]);

export function FindScreen() {
  const { list, failed } = useMedicines();
  const [query, setQuery] = useState('');
  const urgent = isEmergency(query);
  const { bySymptom, found, hidden } = findMedicines(query, list ?? [], SYMPTOM_SEARCH);
  const asked = query.trim().length > 1;

  const header = (
    <>
      <Text accessibilityRole="header" style={[type.hero, s.onDark]}>
        {SYMPTOM_SEARCH ? 'How are you feeling?' : 'Find a medicine'}
      </Text>
      <View style={s.search}>
        <Icon name="search" size={22} tint={color.primary} />
        <TextInput style={s.input} value={query} onChangeText={setQuery} returnKeyType="search" autoCorrect={false}
          accessibilityLabel="Search your medicines" placeholderTextColor={color.muted}
          placeholder={SYMPTOM_SEARCH ? 'Try “headache” or “Dolo”' : 'Type a medicine name'} />
      </View>
      {SYMPTOM_SEARCH && <Chips options={chips} value={query} onChange={setQuery} />}
    </>
  );

  return (
    <Page heroHeight={SYMPTOM_SEARCH ? 200 : 150} header={header} sheet={color.bg} tabs>
      {urgent ? (
        <View style={s.urgent} accessibilityLiveRegion="assertive">
          <Text accessibilityRole="header" style={[type.heading, s.onDark]}>This could be an emergency</Text>
          <Text style={[type.body, s.onDark]}>Don’t wait to search for a medicine. Get help now.</Text>
          <Button title="Call 112" variant="outline" onPress={() => Linking.openURL('tel:112').catch(() => {})} />
        </View>
      ) : failed ? (
        <Text style={type.body}>We couldn’t open your medicines. Close the app and try again.</Text>
      ) : !list ? null : !asked ? (
        <Text style={type.body}>
          {SYMPTOM_SEARCH ? 'Type how you feel, or a medicine name.' : 'Type a medicine name.'} Only your own
          medicines that are in date are shown.
        </Text>
      ) : !found.length ? (
        <EmptyState art="magnifier" height={150} title="Nothing at home for this"
          text="Best to ask a doctor or pharmacist. Or check the spelling and try again.">
          <Text style={[type.small, s.center]}>
            {hidden ? 'Medicines prescribed for one person are not suggested. ' : ''}Expired, undated and used up
            medicines are not shown.
          </Text>
          <Button title="Scan a medicine" variant="accent" onPress={() => router.navigate('/scan')} />
        </EmptyState>
      ) : (
        <>
          <Text accessibilityRole="header" style={type.title}>
            {bySymptom
              ? `${found.length} of yours ${found.length === 1 ? 'is' : 'are'} used for ${query.trim().toLowerCase()}`
              : `${found.length} at home`}
          </Text>
          {hidden > 0 && <Text style={type.small}>Medicines prescribed for one person are not suggested.</Text>}
          {sharedIngredients(found).map(({ ingredient, names }) => (
            <Text key={ingredient} style={[type.body, s.warn]}>
              <Text style={s.bold}>
                {`${names.join(' and ')} ${names.length > 2 ? 'all' : 'both'} have ${ingredient.toLowerCase()}. `}
              </Text>
              Don’t take them together. Ask a doctor or pharmacist.
            </Text>
          ))}
          {found.map((m) => (
            <Pressable key={m.id} accessibilityRole="button" style={s.row}
              onPress={() => router.push({ pathname: '/medicine/[id]', params: { id: m.id } })}>
              <View style={s.thumb}><Thumb medicine={m} height={76} /></View>
              <View style={s.details}>
                <Text numberOfLines={3} style={s.name}>{m.name}</Text>
                <Text style={type.small}>
                  {[ingredientsOf(m).join(' + ') || m.strength, m.quantity !== null && `${m.quantity} left`]
                    .filter(Boolean).join(', ')}
                </Text>
                {!!m.person && <Text style={[type.small, s.bold]}>{`Only for ${m.person}, as their doctor advised.`}</Text>}
                <StatusPill status={statusOf(m.expiry)} />
              </View>
            </Pressable>
          ))}
          <Text style={type.small}>Not medical advice. Check the label, and ask a doctor if you’re unsure.</Text>
        </>
      )}
    </Page>
  );
}

const s = StyleSheet.create({
  onDark: { color: color.surface },
  center: { textAlign: 'center' },
  bold: { fontFamily: font.semibold },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: color.surface, borderRadius: 27,
    paddingHorizontal: 18 },
  input: { flex: 1, minHeight: 54, fontFamily: font.regular, fontSize: 17, color: color.ink },
  urgent: { backgroundColor: color.danger, borderRadius: 24, padding: 18, gap: 12 },
  warn: { backgroundColor: color.soonBg, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 12 },
  row: { ...card, flexDirection: 'row', gap: 14, alignItems: 'center', padding: 10 },
  thumb: { width: 76 },
  details: { flex: 1, gap: 4 },
  name: { fontFamily: font.semibold, fontSize: 19, color: color.ink },
});
