import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSession } from '@/features/account/session';
import { color, font, type } from '@/core/theme';
import { Button, EmptyState, Logo, Page, RoundButton } from '@/shared/ui';

import { statusOf } from './medicine';
import { MedicineCard } from './parts';
import { useMedicines } from './store';

const openSettings = () => router.push('/settings');

export function HomeScreen() {
  const { list, failed } = useMedicines();
  const { user } = useSession();
  const insets = useSafeAreaInsets();
  const attention = list?.filter((m) => statusOf(m.expiry) !== 'ok') ?? [];
  // Expiring soon is still good to use; expired and undated are not.
  const good = list?.filter((m) => ['ok', 'soon'].includes(statusOf(m.expiry))).length ?? 0;

  if (!list && !failed) return <Loading />;

  if (!list?.length) {
    return (
      <Page heroHeight={150} sheet={color.bg} tabs
        header={
          <View style={s.row}>
            <Logo />
            <Text style={s.wordmark}>dawaipeti</Text>
            <RoundButton icon="settings" label="Settings" onPress={openSettings} />
          </View>
        }>
        {failed ? (
          <Text style={type.body}>We couldn’t open your medicines. Close the app and try again.</Text>
        ) : (
          <EmptyState art="boxEmpty" height={176} title="Your peti is empty"
            text="Take out your medicines and scan them one by one. It only takes a few minutes.">
            <Button title="Scan your first medicine" icon="camera" variant="accent" onPress={() => router.navigate('/scan')} />
          </EmptyState>
        )}
      </Page>
    );
  }

  const header = (
    <>
      <View style={s.row}>
        <Pressable accessibilityRole="button" accessibilityLabel="Settings" onPress={openSettings} style={s.avatar}>
          <Text style={s.initial}>{(user?.email ?? 'D')[0].toUpperCase()}</Text>
        </Pressable>
        <Text style={s.hello}>Hello</Text>
        <RoundButton icon="settings" label="Settings" onPress={openSettings} />
      </View>
      <View style={s.count}>
        <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={s.big}>{list.length === 1 ? '1 medicine' : `${list.length} medicines`}</Text>
        <Text style={[type.body, s.onDark]}>{`at home, ${good} good to use`}</Text>
      </View>
    </>
  );

  return (
    // The box sits under the settings button and ends above the sheet.
    <Page heroHeight={274} header={header} corner={{ name: 'boxCoral', height: 130, top: insets.top + 60 }}
      sheet={color.bg} tabs>
      <Button title="I took a medicine" onPress={() => router.push('/update')} />
      <Button title="Check a prescription" variant="soft"
        onPress={() => router.navigate({ pathname: '/scan', params: { kind: 'prescription' } })} />
      <Text style={type.title}>{attention.length ? 'Needs attention' : 'Nothing needs attention'}</Text>
      {attention.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.scroll} contentContainerStyle={s.cards}>
          {attention.map((m) => <MedicineCard key={m.id} medicine={m} small />)}
        </ScrollView>
      )}
      <Button title="See all medicines" variant="soft" onPress={() => router.navigate('/medicines')} />
    </Page>
  );
}

function Loading() {
  const bone = (width: number | '100%', height: number, dark?: boolean) => (
    <View style={{ width, height, borderRadius: Math.min(height / 2, 24),
      backgroundColor: dark ? color.onPrimarySoft : color.skeleton }} />
  );
  return (
    <Page heroHeight={260} sheet={color.bg} tabs
      header={
        <View accessible accessibilityLabel="Loading your medicines" style={s.bones}>
          {bone(46, 46, true)}
          {bone(210, 34, true)}
          {bone(160, 18, true)}
        </View>
      }>
      {bone(150, 22)}
      {bone('100%', 136)}
      {bone('100%', 56)}
    </Page>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  wordmark: { flex: 1, fontFamily: font.semibold, fontSize: 32, letterSpacing: -0.9, color: color.surface },
  avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: color.accent, alignItems: 'center',
    justifyContent: 'center' },
  initial: { fontFamily: font.semibold, fontSize: 20, color: color.ink },
  hello: { flex: 1, fontFamily: font.medium, fontSize: 19, color: color.surface },
  count: { marginTop: 12, maxWidth: '62%' },
  big: { fontFamily: font.semibold, fontSize: 38, lineHeight: 42, letterSpacing: -0.7, color: color.surface },
  onDark: { color: color.surface },
  scroll: { marginHorizontal: -22, flexGrow: 0 },
  // Room for the card shadows.
  cards: { gap: 12, paddingHorizontal: 22, paddingTop: 2, paddingBottom: 20 },
  bones: { gap: 14 },
});
