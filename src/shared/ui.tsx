import { useIsFocused } from 'expo-router';
import { Image, type ImageStyle } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  type StyleProp,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  type TextInputProps,
  type TextStyle,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { color, font, TAB_BAR_SPACE, type } from '@/core/theme';

import { type ArtName, arts } from './art';

const icons = {
  back: { ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' },
  next: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  clock: { ios: 'clock', android: 'schedule', web: 'schedule' },
  question: { ios: 'questionmark', android: 'question_mark', web: 'question_mark' },
  info: { ios: 'info.circle', android: 'info', web: 'info' },
  camera: { ios: 'camera', android: 'photo_camera', web: 'photo_camera' },
  settings: { ios: 'gearshape', android: 'settings', web: 'settings' },
  home: { ios: 'house', android: 'home', web: 'home' },
  box: { ios: 'archivebox', android: 'inventory_2', web: 'inventory_2' },
  search: { ios: 'magnifyingglass', android: 'search', web: 'search' },
  trash: { ios: 'trash', android: 'delete', web: 'delete' },
  heart: { ios: 'heart.fill', android: 'favorite', web: 'favorite' },
} satisfies Record<string, SymbolViewProps['name']>;

export type IconName = keyof typeof icons;

export function Icon({ name, size = 24, tint = color.ink }: { name: IconName; size?: number; tint?: string }) {
  return <SymbolView name={icons[name]} size={size} tintColor={tint} />;
}

/** An illustration from the design, sized by its height. */
export function Art({ name, height, style }: { name: ArtName; height: number; style?: StyleProp<ImageStyle> }) {
  const window = useWindowDimensions();
  const { source, ratio } = arts[name];
  // Heights are for the design's 844 tall screen; shorter phones get smaller pictures.
  const h = height * Math.min(1, window.height / 844);
  return <Image source={source} style={[{ height: h, width: h * ratio }, style]} contentFit="contain" />;
}

const tones = {
  teal: { bg: color.primary, circle: color.primaryLight },
  aqua: { bg: color.aqua, circle: color.aquaLight },
  coral: { bg: color.coralBg, circle: color.coralLight },
};

type PageProps = {
  tone?: keyof typeof tones;
  /** Text and controls on the coloured top. */
  header?: ReactNode;
  /** Least height of the coloured top, on the design's 844 tall screen. */
  heroHeight?: number;
  /** Puts the header and the big circle in the middle, for an illustration. */
  centered?: boolean;
  /** A picture pinned to the right of the top. */
  corner?: { name: ArtName; height: number; top: number };
  sheet?: string;
  /** Leave room for the floating tab bar. */
  tabs?: boolean;
  children: ReactNode;
};

/** The design's screen: a coloured top with a circle, and a rounded sheet over it. */
export function Page({ tone = 'teal', header, heroHeight = 0, centered, corner, sheet = color.surface, tabs, children }: PageProps) {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const focused = useIsFocused();
  const { bg, circle } = tones[tone];
  // Shorter phones get a shorter top, so the sheet keeps its room.
  const height = heroHeight * Math.min(1, window.height / 844);
  const size = centered ? window.width * 1.1 : 330;

  return (
    <KeyboardAvoidingView style={[s.fill, { backgroundColor: sheet }]} behavior="padding">
      {focused && <StatusBar style={tone === 'teal' ? 'light' : 'dark'} />}
      <ScrollView contentContainerStyle={s.grow} keyboardShouldPersistTaps="handled" bounces={false}>
        <View style={[s.hero, { backgroundColor: bg, minHeight: height, paddingTop: insets.top + 10 }, centered && s.center]}>
          <View style={[s.circle, { backgroundColor: circle, width: size, height: size, borderRadius: size / 2 },
            centered ? { top: Math.max(insets.top, height / 2 - size / 2) } : { right: -90, top: -60 }]} />
          {corner && <Art {...corner} style={[s.corner, { top: corner.top }]} />}
          {header}
        </View>
        <View style={[s.sheet, { backgroundColor: sheet, paddingBottom: insets.bottom + (tabs ? TAB_BAR_SPACE : 24) }]}>
          {children}
        </View>
      </ScrollView>
      {/* Keeps the sheet from scrolling under the status bar. */}
      <View style={[s.statusFill, { height: insets.top, backgroundColor: bg }]} />
    </KeyboardAvoidingView>
  );
}

export function RoundButton({ icon, label, onPress, light }: {
  icon: IconName;
  label: string;
  onPress: () => void;
  /** White, for use on a pale background. */
  light?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4}
      style={({ pressed }) => [s.round, light && s.roundLight, pressed && s.dim]}>
      <Icon name={icon} tint={light ? color.ink : color.surface} />
    </Pressable>
  );
}

/** The back button beside a screen's title, on the coloured top. */
export function BackHeader({ title, label = 'Back', onBack, titleStyle }: {
  title: string;
  label?: string;
  onBack: () => void;
  titleStyle?: StyleProp<TextStyle>;
}) {
  return (
    <View style={s.backHeader}>
      <RoundButton icon="back" label={label} onPress={onBack} />
      <Text accessibilityRole="header" style={[type.heading, s.backTitle, titleStyle]}>{title}</Text>
    </View>
  );
}

/** A red line under a form. Read out when it appears. */
export function ErrorText({ children }: { children: ReactNode }) {
  return <Text accessibilityLiveRegion="polite" style={[type.small, s.errorText]}>{children}</Text>;
}

/** A tinted box around something to take care about. */
export function Warning({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[type.body, s.warning, style]}>{children}</Text>;
}

type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'accent' | 'soft' | 'outline' | 'link' | 'danger';
  icon?: IconName;
  trailing?: IconName;
  disabled?: boolean;
};

export function Button({ title, onPress, variant = 'primary', icon, trailing, disabled }: ButtonProps) {
  const tint = variant === 'primary' ? color.surface : color.ink;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [s.button, s[variant], (pressed || disabled) && s.dim]}>
      {icon && <Icon name={icon} size={20} tint={tint} />}
      <Text style={[s.buttonText, { color: tint }, variant === 'link' && s.linkText, variant === 'danger' && s.dangerText]}>
        {title}
      </Text>
      {trailing && <Icon name={trailing} size={20} tint={tint} />}
    </Pressable>
  );
}

/** "New here? Create an account", pinned to the bottom of a form. */
export function FooterLink({ text, link, onPress }: { text: string; link: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={s.footer}>
      <Text style={[type.body, s.textCenter]}>
        {`${text} `}
        <Text style={s.linkText}>{link}</Text>
      </Text>
    </Pressable>
  );
}

type FieldProps = TextInputProps & { label: string; error?: string; hint?: string };

export function Field({ label, error, hint, ...props }: FieldProps) {
  return (
    <View style={s.field}>
      <Text style={type.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={color.muted}
        style={[s.input, !!error && s.inputError]}
        {...props}
      />
      {error ? <Text style={s.error}>{error}</Text> : !!hint && <Text style={s.hint}>{hint}</Text>}
    </View>
  );
}

export function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={() => onChange(!checked)}
      style={s.checkRow}>
      <View style={[s.box, checked && s.boxOn]}>{checked && <Icon name="check" size={18} tint={color.surface} />}</View>
      <Text style={[type.small, s.fill]}>{label}</Text>
    </Pressable>
  );
}

/** A labelled on/off row, for a card. */
export function SwitchRow({ icon, title, text, value, onChange }: {
  icon?: IconName;
  title: string;
  text: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <View style={s.switchRow}>
      {icon && <Icon name={icon} size={28} tint={color.accent} />}
      <View style={s.fill}>
        <Text style={type.label}>{title}</Text>
        <Text style={type.small}>{text}</Text>
      </View>
      <Switch accessibilityLabel={title} value={value} onValueChange={onChange}
        trackColor={{ false: color.border, true: color.primary }} thumbColor={color.surface} />
    </View>
  );
}

export function Chips<T extends string>({ options, value, onChange }: {
  options: [T, string][];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={s.chips}>
      {options.map(([key, label]) => (
        <Pressable
          key={key}
          accessibilityRole="button"
          accessibilityState={{ selected: key === value }}
          onPress={() => onChange(key)}
          style={[s.chip, key === value && s.chipOn]}>
          <Text style={[type.label, key === value && s.onDark]}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** A centred picture, title and line of text, for empty screens. */
export function EmptyState({ art, height, title, text, onDark, children }: {
  art: ArtName;
  height: number;
  title: string;
  text: string;
  onDark?: boolean;
  children?: ReactNode;
}) {
  return (
    <View style={s.empty}>
      <Art name={art} height={height} style={s.emptyArt} />
      <Text accessibilityRole="header" style={[type.hero, s.textCenter, onDark && s.onDark]}>{title}</Text>
      <Text style={[type.lead, s.textCenter, onDark && s.onDark]}>{text}</Text>
      {children}
    </View>
  );
}

/** White logo, for the teal headers. */
export function Logo({ height = 38 }: { height?: number }) {
  return (
    <Image source={require('../../assets/art/logo.svg')} accessibilityLabel="Dawaipeti"
      style={{ height, width: (height * 68) / 86 }} />
  );
}

export const s = StyleSheet.create({
  fill: { flex: 1 },
  grow: { flexGrow: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  textCenter: { textAlign: 'center' },
  onDark: { color: color.surface },
  dim: { opacity: 0.6 },
  hero: { paddingHorizontal: 20, paddingBottom: 48, gap: 16, overflow: 'hidden' },
  circle: { position: 'absolute' },
  corner: { position: 'absolute', right: 18 },
  sheet: { flexGrow: 1, marginTop: -32, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingTop: 24,
    paddingHorizontal: 22, gap: 14 },
  statusFill: { position: 'absolute', top: 0, left: 0, right: 0 },
  round: { width: 46, height: 46, borderRadius: 23, backgroundColor: color.onPrimarySoft, alignItems: 'center',
    justifyContent: 'center' },
  roundLight: { backgroundColor: color.surface, boxShadow: '0 6px 20px rgba(18,49,46,0.08)' },
  backHeader: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  backTitle: { flex: 1, color: color.surface },
  errorText: { color: color.danger },
  warning: { backgroundColor: color.peach, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10 },
  button: { minHeight: 56, borderRadius: 28, paddingHorizontal: 22, flexDirection: 'row', gap: 10,
    alignItems: 'center', justifyContent: 'center' },
  primary: { backgroundColor: color.primary },
  accent: { backgroundColor: color.accent },
  soft: { backgroundColor: color.mint },
  outline: { backgroundColor: color.surface, borderWidth: 1.5, borderColor: color.border },
  link: { minHeight: 44 },
  danger: { minHeight: 44 },
  buttonText: { fontFamily: font.semibold, fontSize: 18, textAlign: 'center', flexShrink: 1 },
  linkText: { fontFamily: font.semibold, color: color.primary },
  dangerText: { color: color.danger },
  footer: { marginTop: 'auto', minHeight: 44, justifyContent: 'center' },
  field: { gap: 6 },
  input: { ...type.body, lineHeight: undefined, minHeight: 54, borderWidth: 1.5, borderColor: color.border,
    borderRadius: 18, paddingHorizontal: 16, textAlignVertical: 'center', backgroundColor: color.surface },
  inputError: { borderColor: color.danger },
  error: { ...type.small, fontFamily: font.medium, color: color.danger },
  hint: { ...type.small, fontFamily: font.medium, color: color.soon },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, borderRadius: 22, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: color.surface },
  chipOn: { backgroundColor: color.ink },
  switchRow: { flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 58 },
  checkRow: { flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 44 },
  box: { width: 24, height: 24, borderWidth: 1.5, borderColor: color.border, borderRadius: 6,
    alignItems: 'center', justifyContent: 'center', backgroundColor: color.surface },
  boxOn: { backgroundColor: color.primary, borderColor: color.primary },
  empty: { flexGrow: 1, justifyContent: 'center', gap: 12 },
  emptyArt: { alignSelf: 'center', marginBottom: 8 },
});
