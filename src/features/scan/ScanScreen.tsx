import { File } from 'expo-file-system';
import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { idToken } from '@/core/firebase';
import { color, type } from '@/core/theme';
import { blankDraft, toDraft } from '@/features/medicines/medicine';
import type { Line } from '@/features/prescription/compare';
import { blankLine, NamesStep, type NameLine } from '@/features/prescription/NamesStep';
import { ResultStep } from '@/features/prescription/ResultStep';
import type { ArtName } from '@/shared/art';
import { Art, Button, Page } from '@/shared/ui';

import { CameraStep, type Photo } from './CameraStep';
import { CheckStep, type Item } from './CheckStep';
import type { PrescriptionLine, Reading } from './reading';

type Problem = 'unclear' | 'offline' | 'server' | 'no_key' | 'bad_key' | 'no_credit' | 'rate_limit' | 'data_policy'
  | 'sign_in' | 'limit_day' | 'limit_month' | 'limit_app';

type Step =
  | { at: 'camera' }
  | { at: 'reading' }
  | { at: 'check'; found: Item[]; unread: number }
  | { at: 'names'; lines: NameLine[] }
  | { at: 'result'; lines: Line[] }
  | { at: Problem };

const looks: Record<Problem, { art: ArtName; size: number; tone: 'coral' | 'teal' | 'aqua' }> = {
  unclear: { art: 'phone', size: 300, tone: 'coral' },
  offline: { art: 'cloud', size: 210, tone: 'teal' },
  server: { art: 'brokenCapsule', size: 250, tone: 'aqua' },
  no_key: { art: 'brokenCapsule', size: 250, tone: 'aqua' },
  bad_key: { art: 'brokenCapsule', size: 250, tone: 'aqua' },
  rate_limit: { art: 'brokenCapsule', size: 250, tone: 'aqua' },
  no_credit: { art: 'brokenCapsule', size: 250, tone: 'aqua' },
  data_policy: { art: 'brokenCapsule', size: 250, tone: 'aqua' },
  sign_in: { art: 'brokenCapsule', size: 250, tone: 'aqua' },
  limit_day: { art: 'phone', size: 300, tone: 'coral' },
  limit_month: { art: 'phone', size: 300, tone: 'coral' },
  limit_app: { art: 'phone', size: 300, tone: 'coral' },
};

const problems: Record<Problem, [title: string, text: string]> = {
  unclear: ['We couldn’t read this photo', 'Lay the strip flat, use good light and avoid shine on the foil.'],
  offline: ['You’re offline', 'You can still see your saved medicines. Scanning needs the internet.'],
  server: ['Something broke on our side', 'Your medicines are safe. Please try again in a minute.'],
  no_key: ['Scanning isn’t set up yet', 'The server has no AI key. You can type medicines in for now.'],
  bad_key: ['The AI key didn’t work', 'Check the key on the server. You can type medicines in for now.'],
  no_credit: ['The AI account is out of credit', 'Add credit at openrouter.ai, or raise the key’s spending limit. You can type medicines in for now.'],
  rate_limit: ['The AI service is busy', 'Wait a minute and try again, or type the medicines in.'],
  data_policy: ['A privacy setting blocked the scan', 'No AI provider fits your OpenRouter privacy settings. Check them, or use another model. You can type medicines in for now.'],
  sign_in: ['Please log in again', 'We couldn’t check who is scanning. Log out in Settings, log in and try again.'],
  limit_day: ['Daily scan limit reached', 'You can scan again tomorrow. You can still type medicines in.'],
  limit_month: ['Monthly scan limit reached', 'You can scan again next month. You can still type medicines in.'],
  limit_app: ['Scanning is paused for today', 'Too many photos were scanned today. Try tomorrow, or type medicines in.'],
};

export function ScanScreen() {
  const focused = useIsFocused();
  const [step, setStep] = useState<Step>({ at: 'camera' });
  const [photos, setPhotos] = useState<Photo[]>([]);
  const request = useRef<AbortController>(null);

  const prescription = useLocalSearchParams<{ kind?: string }>().kind === 'prescription';

  /** Removes the temporary copies; a saved medicine has its own. */
  const forget = (old: Photo[]) => old.forEach((p) => {
    try {
      new File(p.uri).delete();
    } catch {
      // The phone clears its cache anyway.
    }
  });

  const restart = () => {
    forget(photos);
    setPhotos([]);
    setStep({ at: 'camera' });
  };

  const read = async () => {
    const controller = new AbortController();
    request.current = controller;
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 60_000);
    setStep({ at: 'reading' });
    try {
      const token = await idToken();
      const res = await fetch(prescription ? '/api/scan?kind=prescription' : '/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
        body: JSON.stringify({ images: photos.map((p) => p.base64) }),
        signal: controller.signal,
      });
      const body = await res.json().catch(() => ({}));
      if (controller.signal.aborted && !timedOut) return;
      if (!res.ok || !Array.isArray(body.medicines)) {
        setStep({ at: Object.hasOwn(problems, body.error) ? (body.error as Problem) : 'server' });
        return;
      }
      if (!body.medicines.length) return setStep({ at: 'unclear' });
      if (prescription) {
        const lines: PrescriptionLine[] = body.medicines;
        return setStep({
          at: 'names',
          lines: lines.map((l, key) => ({
            key, name: l.name, strength: l.strength, quantity: l.quantity ? String(l.quantity) : '', unclear: !l.sure.name,
          })),
        });
      }
      const medicines: Reading[] = body.medicines;
      const seen = new Set(medicines.flatMap((m) => m.photos));
      setStep({
        at: 'check',
        unread: photos.length - seen.size,
        found: medicines.map((m, key) => ({
          key,
          photoUri: photos[m.photos[0]]?.uri,
          unclear: { name: !m.sure.name, strength: !m.sure.strength, ingredient: !m.sure.ingredient, expiry: !m.sure.expiry, quantity: !m.sure.quantity },
          // An unread date is a question for the user, not "no expiry date".
          draft: { ...toDraft({ ...m, expiry: m.expiry || null }), noExpiry: false },
        })),
      });
    } catch {
      if (timedOut) setStep({ at: 'server' });
      else if (!controller.signal.aborted) setStep({ at: 'offline' });
    } finally {
      clearTimeout(timer);
    }
  };

  const typeIn = () => setStep(prescription ? { at: 'names', lines: [blankLine(0)] }
    : { at: 'check', found: [{ key: 0, draft: blankDraft }], unread: 0 });

  switch (step.at) {
    case 'camera':
      // The camera only runs while this tab is showing.
      return focused ? (
        <CameraStep photos={photos} onDone={read} onType={typeIn} prescription={prescription}
          onKind={(kind) => {
            restart();
            router.setParams({ kind });
          }}
          onPhoto={(p) => setPhotos((all) => [...all, p])}
          onUndo={() => {
            forget(photos.slice(-1));
            setPhotos((all) => all.slice(0, -1));
          }} />
      ) : null;

    case 'reading':
      return (
        <Page tone="aqua" centered heroHeight={470}
          header={
            <View style={s.scanning}>
              <Art name="stripCoralPills" height={300} />
              <View style={s.beam} />
            </View>
          }>
          <Text accessibilityRole="header" style={type.heading}>
            {photos.length === 1 ? 'Reading your photo' : `Reading your ${photos.length} photos`}
          </Text>
          <Text style={type.body}>This takes a few seconds.</Text>
          <ActivityIndicator size="large" color={color.primary} />
          <View style={s.bottom}>
            <Button title="Cancel" variant="soft"
              onPress={() => {
                request.current?.abort();
                setStep({ at: 'camera' });
              }} />
          </View>
        </Page>
      );

    case 'check':
      return (
        <CheckStep found={step.found} unread={step.unread} onDiscard={restart}
          onSaved={() => {
            restart();
            router.navigate('/medicines');
          }} />
      );

    case 'names':
      return (
        <NamesStep lines={step.lines} photos={photos.map((p) => p.uri)} onDiscard={restart}
          onCompare={(lines) => setStep({ at: 'result', lines })} />
      );

    case 'result':
      return (
        <ResultStep lines={step.lines}
          onBack={() => setStep({ at: 'names', lines: step.lines.map((l, key) => ({ ...l, key })) })}
          onAgain={restart}
          onDone={() => {
            restart();
            router.setParams({ kind: '' });
            router.navigate('/');
          }} />
      );

    default: {
      const [title, standard] = problems[step.at];
      const text = prescription && step.at === 'unclear' ? 'Use good light and fit the whole page in the photo.' : standard;
      const look = looks[step.at];
      return (
        <Page tone={look.tone} centered heroHeight={420} header={<Art name={look.art} height={look.size} />}>
          <Text accessibilityRole="header" style={type.heading}>{title}</Text>
          <Text style={type.lead}>{text}</Text>
          <View style={s.bottom}>
            {step.at === 'unclear' && <Button title="Take it again" variant="accent" onPress={restart} />}
            {step.at === 'offline' && <Button title="See my medicines" onPress={() => router.navigate('/medicines')} />}
            {step.at !== 'unclear' && !step.at.startsWith('limit_') && (
              <Button title="Try again" variant={step.at === 'offline' ? 'soft' : 'primary'} onPress={read} />
            )}
            <Button title="Type it in instead" variant="soft" onPress={typeIn} />
            <Button title="Back to camera" variant="link" onPress={() => setStep({ at: 'camera' })} />
          </View>
        </Page>
      );
    }
  }
}

const s = StyleSheet.create({
  scanning: { alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch' },
  beam: { position: 'absolute', left: 50, right: 50, height: 5, borderRadius: 3, backgroundColor: color.accent },
  bottom: { marginTop: 'auto', gap: 10 },
});
