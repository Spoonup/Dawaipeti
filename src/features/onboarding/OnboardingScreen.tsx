import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSession } from '@/features/account/session';
import { color, font, type } from '@/core/theme';
import type { ArtName } from '@/shared/art';
import { Art, Button, Page } from '@/shared/ui';

type Step = { title: string; text: string; art: ArtName; size: number; tone: 'aqua' | 'teal' | 'coral' };

const steps: Step[] = [
  { title: 'All your medicines,\nin one peti', text: 'See what’s at home, what it’s for and how much is left.',
    art: 'boxTeal', size: 370, tone: 'aqua' },
  { title: 'Just take a photo', text: 'No typing. We read the name, expiry date and quantity for you.',
    art: 'phone', size: 380, tone: 'teal' },
  { title: 'Know before it expires', text: 'We’ll remind you in time, so the medicines that matter are always ready.',
    art: 'bell', size: 340, tone: 'coral' },
];

export function OnboardingScreen() {
  const [step, setStep] = useState(0);
  const { finishOnboarding } = useSession();
  const insets = useSafeAreaInsets();
  const last = step === steps.length - 1;
  const { title, text, art, size, tone } = steps[step];

  return (
    <View style={s.fill}>
      <Page tone={tone} centered heroHeight={530} header={<Art name={art} height={size * 0.95} />}>
        <Text accessibilityRole="header" style={type.hero}>{title}</Text>
        <Text style={type.lead}>{text}</Text>
        <View style={s.row}>
          <View accessible accessibilityLabel={`Step ${step + 1} of ${steps.length}`} style={s.dots}>
            {steps.map((_, i) => <View key={i} style={[s.dot, i === step && s.dotOn]} />)}
          </View>
          <Button title={last ? 'Get started' : 'Next'} trailing="next" variant={last ? 'accent' : 'primary'}
            onPress={last ? finishOnboarding : () => setStep(step + 1)} />
        </View>
      </Page>
      <Pressable accessibilityRole="button" onPress={finishOnboarding} style={[s.skip, { top: insets.top + 4 }]}>
        <Text style={[s.skipText, tone === 'teal' && s.onDark]}>Skip</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  row: { marginTop: 'auto', paddingTop: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: color.dot },
  dotOn: { width: 26, backgroundColor: color.primary },
  skip: { position: 'absolute', right: 12, minHeight: 44, paddingHorizontal: 12, justifyContent: 'center' },
  skipText: { fontFamily: font.semibold, fontSize: 17, color: color.ink },
  onDark: { color: color.surface },
});
