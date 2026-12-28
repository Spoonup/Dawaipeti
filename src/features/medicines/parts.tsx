import { Image } from 'expo-image';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { card, color, font, type } from '@/core/theme';
import { Art, Icon, type IconName } from '@/shared/ui';

import { type Medicine, type Status, statusOf } from './medicine';
import { photoUri } from './store';
import { shortUse, usesOf } from './uses';

const pills: Record<Status, { icon: IconName; text: string; bg: string; fg: string }> = {
  ok: { icon: 'check', text: 'In date', bg: color.okBg, fg: color.ok },
  soon: { icon: 'clock', text: 'Expiring soon', bg: color.soonBg, fg: color.soon },
  expired: { icon: 'close', text: 'Expired', bg: color.dangerBg, fg: color.danger },
  none: { icon: 'question', text: 'No expiry date', bg: color.soonBg, fg: color.soon },
};

export function StatusPill({ status, text }: { status: Status; text?: string }) {
  const p = pills[status];
  return (
    <View style={[s.pill, { backgroundColor: p.bg }]}>
      <Icon name={p.icon} size={16} tint={p.fg} />
      <Text style={[s.pillText, { color: p.fg }]}>{text ?? p.text}</Text>
    </View>
  );
}

/** Use and caution from the app's own table, or an honest "we don't know". */
export function UsedFor({ medicine }: { medicine: { name: string; ingredient?: string } }) {
  const found = usesOf(medicine);
  const ingredient = medicine.ingredient?.trim() || found?.uses.map((u) => u.name).join(' + ');
  return (
    <View style={s.used}>
      <Text style={type.body}>
        <Text style={s.bold}>Used for: </Text>
        {found ? shortUse(found.uses) : 'no information is available. Ask a pharmacist.'}
      </Text>
      {!!ingredient && (
        <Text style={type.small}>
          {`Ingredient: ${ingredient}${found?.fromName ? ' (matched by the name, so check the pack)' : ''}`}
        </Text>
      )}
      {found?.uses.map((u) => (
        <Text key={u.name} style={type.small}>
          {found.uses.length > 1 ? `${u.name}: ${u.caution}` : u.caution}
        </Text>
      ))}
      {found && <Text style={type.small}>Not medical advice. Check the label, and ask a doctor if unsure.</Text>}
    </View>
  );
}

/** The photo, or a drawing of a strip when there is none. */
export function Thumb({ medicine: m, height }: { medicine: Medicine; height: number }) {
  const expired = statusOf(m.expiry) === 'expired';
  return (
    <View style={[s.thumb, { height, backgroundColor: expired ? color.peach : color.mint }]}>
      {m.photo ? (
        <Image source={{ uri: photoUri(m.photo) }} style={s.photo} contentFit="cover" />
      ) : (
        <Art name={expired ? 'stripPeach' : 'stripCoralPills'} height={height - 14} />
      )}
    </View>
  );
}

/** A picture beside the name; the children go under the name. Tappable when given onPress. */
export function MedicineRow({ medicine, height, nameSize = 19, onPress, style, children }: {
  medicine: Medicine;
  height: number;
  nameSize?: number;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const content = (
    <>
      <View style={{ width: height }}><Thumb medicine={medicine} height={height} /></View>
      <View style={s.details}>
        <Text numberOfLines={3} style={[s.name, { fontSize: nameSize }]}>{medicine.name}</Text>
        {children}
      </View>
    </>
  );
  return onPress ? (
    <Pressable accessibilityRole="button" style={[s.row, style]} onPress={onPress}>{content}</Pressable>
  ) : (
    <View style={[s.row, style]}>{content}</View>
  );
}

/** A card in the two-column list, or a narrow one in Home's "Needs attention" row. */
export function MedicineCard({ medicine: m, small }: { medicine: Medicine; small?: boolean }) {
  const found = usesOf(m);
  const details = [m.person && `For ${m.person}`, found?.uses.map((u) => u.name).join(' + ') ?? m.strength,
    m.quantity !== null && `${m.quantity} left`]
    .filter(Boolean).join(', ');
  return (
    <Pressable accessibilityRole="button" style={[s.card, small ? s.small : s.half]}
      onPress={() => router.push({ pathname: '/medicine/[id]', params: { id: m.id } })}>
      <Thumb medicine={m} height={small ? 70 : 104} />
      <View style={s.text}>
        <Text numberOfLines={2} style={s.name}>{m.name}</Text>
        {!small && (
          <Text numberOfLines={3} style={[type.small, s.use]}>
            {found ? shortUse(found.uses) : 'No use information. Ask a pharmacist.'}
          </Text>
        )}
        {!small && !!details && <Text numberOfLines={2} style={type.small}>{details}</Text>}
      </View>
      <StatusPill status={statusOf(m.expiry)} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  details: { flex: 1, gap: 4 },
  pill: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 20,
    paddingLeft: 8, paddingRight: 10, paddingVertical: 4 },
  pillText: { fontFamily: font.medium, fontSize: 15, flexShrink: 1 },
  used: { backgroundColor: color.mint, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 12, gap: 6 },
  bold: { fontFamily: font.semibold },
  use: { color: color.ink },
  card: { ...card, padding: 8, paddingBottom: 14, gap: 8 },
  half: { width: '48.3%' },
  small: { width: 152 },
  thumb: { borderRadius: 18, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  photo: { width: '100%', height: '100%' },
  text: { paddingHorizontal: 6 },
  name: { fontFamily: font.semibold, fontSize: 18, color: color.ink },
});
