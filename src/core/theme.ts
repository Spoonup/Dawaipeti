// Teal and coral, from the app UI design. Swap here to change the brand.
export const color = {
  bg: '#F1F8F6',
  surface: '#FFFFFF',
  primary: '#0F766E',
  primaryLight: '#137F76',
  onPrimarySoft: '#2B8A82',
  accent: '#FF8A6B',
  peach: '#FFE6DD',
  coralBg: '#FFCDBD',
  coralLight: '#FFE0D6',
  mint: '#DDF1ED',
  aqua: '#BFE5DE',
  aquaLight: '#D6F0EB',
  ink: '#12312E',
  muted: '#4A625F',
  border: '#7E9A96',
  line: '#E0ECE9',
  dot: '#A9C9C4',
  skeleton: '#D7E9E5',
  camera: '#12312E',
  danger: '#B42318',
  dangerBg: '#FEECEA',
  ok: '#1B6E3C',
  okBg: '#E6F4EA',
  soon: '#8A4B00',
  soonBg: '#FFF1D6',
} as const;

export const font = {
  regular: 'AnekLatin_400Regular',
  medium: 'AnekLatin_500Medium',
  semibold: 'AnekLatin_600SemiBold',
} as const;

// Brand guide: nothing in the app goes below 15.
export const type = {
  hero: { fontFamily: font.semibold, fontSize: 32, lineHeight: 36, letterSpacing: -0.5, color: color.ink },
  heading: { fontFamily: font.semibold, fontSize: 30, lineHeight: 34, letterSpacing: -0.45, color: color.ink },
  title: { fontFamily: font.semibold, fontSize: 20, lineHeight: 24, color: color.ink },
  body: { fontFamily: font.regular, fontSize: 17, lineHeight: 23, color: color.ink },
  lead: { fontFamily: font.regular, fontSize: 18, lineHeight: 24, color: color.muted },
  label: { fontFamily: font.medium, fontSize: 17, color: color.ink },
  small: { fontFamily: font.regular, fontSize: 15, lineHeight: 20, color: color.muted },
} as const;

export const card = {
  backgroundColor: color.surface,
  borderRadius: 24,
  boxShadow: '0 6px 20px rgba(18,49,46,0.08)',
} as const;

/** Room the floating tab bar takes above the bottom inset. */
export const TAB_BAR_SPACE = 116;
