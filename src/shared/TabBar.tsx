import type { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { color, font } from '@/core/theme';

import { Icon, type IconName } from './ui';

type Props = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const tabIcons: Record<string, IconName> = {
  index: 'home', medicines: 'box', scan: 'camera', find: 'search', expired: 'trash',
};

/** The floating bar with the raised coral Scan button. Hidden while scanning. */
export function TabBar({ state, descriptors, emitter, navigateToTab }: Props) {
  const insets = useSafeAreaInsets();
  if (state.routes[state.index].name === 'scan') return null;

  return (
    <View style={[s.bar, { bottom: insets.bottom + 10 }]}>
      {state.routes.map((route, i) => {
        const on = state.index === i;
        const scan = route.name === 'scan';
        const label = descriptors[route.key].options.title ?? route.name;
        const press = () => {
          const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!on && !event.defaultPrevented) navigateToTab(route.key);
        };
        return (
          <Pressable key={route.key} accessibilityRole="tab" accessibilityLabel={label}
            accessibilityState={{ selected: on }} onPress={press}
            style={[s.tab, route.name === 'medicines' && s.wide]}>
            {scan ? (
              <View style={s.scan}><Icon name="camera" size={28} /></View>
            ) : (
              <View style={[s.pill, on && s.pillOn]}>
                <Icon name={tabIcons[route.name]} size={22} tint={on ? color.primary : color.muted} />
              </View>
            )}
            <Text numberOfLines={1} maxFontSizeMultiplier={1}
              style={[s.label, on && s.labelOn, scan && s.labelScan]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  bar: { position: 'absolute', left: 8, right: 8, height: 72, borderRadius: 30, backgroundColor: color.surface,
    flexDirection: 'row', alignItems: 'flex-end', paddingBottom: 8, boxShadow: '0 10px 30px rgba(18,49,46,0.18)' },
  tab: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'flex-end', gap: 1 },
  wide: { flex: 1.3 },
  pill: { width: 48, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  pillOn: { backgroundColor: color.mint },
  scan: { width: 62, height: 62, borderRadius: 31, borderWidth: 4, borderColor: color.surface,
    backgroundColor: color.accent, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: font.medium, fontSize: 15, color: color.muted },
  labelOn: { fontFamily: font.semibold, color: color.primary },
  labelScan: { fontFamily: font.semibold, color: color.ink },
});
