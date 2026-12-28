import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { card, color, type } from '@/core/theme';
import { matchByName, parseUpdate, type Update } from '@/features/find/match';
import { expiryText, isLow, type Medicine, statusOf } from '@/features/medicines/medicine';
import { MedicineRow } from '@/features/medicines/parts';
import { removeMedicine, updateMedicine, useMedicines } from '@/features/medicines/store';
import { BackHeader, Button, Field, Page, Warning } from '@/shared/ui';

type Sent = { text: string; update: Update };
type Done = { name: string; id?: string; before?: number; after?: number };

const left = (m: Medicine) =>
  [m.person && `for ${m.person}`, m.quantity === null ? 'number left not known' : `${m.quantity} left`]
    .filter(Boolean).join(', ');

/** "What changed?", or with an id, the "I took one" shortcut. Nothing is saved before "Yes". */
export function UpdateScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { list, failed } = useMedicines();
  const [text, setText] = useState('');
  const [sent, setSent] = useState<Sent | undefined>(
    id ? { text: '', update: { action: 'take', count: 1, name: '' } } : undefined,
  );
  const [picked, setPicked] = useState(id);
  const [done, setDone] = useState<Done>();
  const [busy, setBusy] = useState(false);

  const update = sent?.update;
  const matches = update && !id ? matchByName(update.name, list ?? []) : [];
  const m = picked ? list?.find((x) => x.id === picked) : matches.length === 1 ? matches[0] : undefined;

  const again = () => {
    if (id) return router.back();
    setSent(undefined);
    setPicked(undefined);
    setDone(undefined);
  };
  const send = () => {
    if (!text.trim()) return;
    setPicked(undefined);
    setSent({ text: text.trim(), update: parseUpdate(text) });
  };

  const save = async (work: () => Promise<unknown>, ok?: () => void, failed?: () => void) => {
    setBusy(true);
    try {
      await work();
      ok?.();
    } catch {
      failed?.();
      Alert.alert('Not saved', 'Something went wrong. Please try again.');
    }
    setBusy(false);
  };
  // The result shows at once, so the confirm card never redraws from the already changed stock.
  const apply = (work: () => Promise<unknown>, result: Done) => {
    setDone(result);
    save(work, undefined, () => setDone(undefined));
  };

  const message = (words: string, open?: Medicine) => (
    <View style={s.card}>
      <Text style={type.body}>{words}</Text>
      {open && (
        <Button title="Open the medicine" onPress={() => router.replace({ pathname: '/medicine/[id]', params: { id: open.id } })} />
      )}
      <Button title={id ? 'Back' : 'Type again'} variant="soft" onPress={again} />
    </View>
  );

  const step = () => {
    if (failed) return message('We couldn’t open your medicines. Close the app and try again.');
    if (!list) return null;
    if (done) {
      const now = list.find((x) => x.id === done.id);
      return (
        <View style={s.card} accessibilityLiveRegion="polite">
          <Text accessibilityRole="header" style={type.title}>{done.id ? 'Updated' : 'Removed'}</Text>
          <Text style={type.body}>{done.id ? `${done.name}: ${done.after} left` : `${done.name} is no longer in your peti.`}</Text>
          {now && isLow(now) && <Warning>Running low. Time to get more.</Warning>}
          <Button title="Done" disabled={busy} onPress={() => router.back()} />
          {done.id && (
            <Button title="Undo" variant="outline" disabled={busy}
              onPress={() => save(() => updateMedicine(done.id!, { quantity: done.before! }), again)} />
          )}
        </View>
      );
    }
    if (!update) {
      return sent ? message('We didn’t understand that. Try “I took 2 Dolo” or “Remove the Digene”.') : null;
    }
    if (update.action === 'count') return message('How many did you take? Type it like “I took 1 Dolo”.');
    if (!m) {
      if (!matches.length) return message('We didn’t find that medicine. Check the name, one medicine at a time.');
      return (
        <>
          <Text accessibilityRole="header" style={type.title}>Which one?</Text>
          {matches.map((x) => (
            <MedicineRow key={x.id} medicine={x} height={72} style={s.row} onPress={() => setPicked(x.id)}>
              <Text style={type.body}>{`${left(x)}, ${x.expiry ? expiryText(x.expiry) : 'no expiry date'}`}</Text>
            </MedicineRow>
          ))}
          <Button title="Type again" variant="soft" onPress={again} />
        </>
      );
    }

    let change: string;
    let confirm: () => void;
    if (update.action === 'remove') {
      change = 'Remove it. It will be deleted from this phone, with its photo.';
      confirm = () => apply(() => removeMedicine(m.id), { name: m.name });
    } else {
      const before = m.quantity;
      if (before === null) return message(`We don’t know how many ${m.name} are left. Add the number with Edit.`, m);
      if (before === 0) return message(`${m.name} shows none left. If that’s wrong, fix it with Edit.`, m);
      if (update.count > before) {
        return message(`${m.name} shows only ${before} left, not ${update.count}. Check the number, or fix it with Edit.`, m);
      }
      const after = before - update.count;
      change = `${before} left, now ${after} left`;
      confirm = () => apply(() => updateMedicine(m.id, { quantity: after }), { name: m.name, id: m.id, before, after });
    }

    return (
      <View style={s.card}>
        <Text accessibilityRole="header" style={type.title}>Is this right?</Text>
        <MedicineRow medicine={m} height={72}>
          <Text style={type.body}>{change}</Text>
        </MedicineRow>
        {statusOf(m.expiry) === 'expired' && update.action === 'take' && (
          <Warning>This one has expired. Please don’t take any more of it.</Warning>
        )}
        <Button title={update.action === 'remove' ? 'Yes, remove' : 'Yes, update'} disabled={busy} onPress={confirm} />
        <Button title="No, change" variant="soft" disabled={busy} onPress={again} />
      </View>
    );
  };

  return (
    <Page sheet={color.bg}
      header={<BackHeader title={id ? 'I took one' : 'What changed?'} onBack={() => router.back()} />}>
      {!id && !done && (
        <>
          <Field label="Type what changed" value={text} onChangeText={setText} onSubmitEditing={send}
            returnKeyType="send" placeholder="I took 2 Dolo" />
          <Text style={type.small}>
            You can also use the microphone on your keyboard, or say “I can’t find the Digene, remove it”.
          </Text>
          <Button title="Send" onPress={send} disabled={!text.trim()} />
        </>
      )}
      {!!sent?.text && !done && <Text style={[type.body, s.said]}>{sent.text}</Text>}
      {step()}
    </Page>
  );
}

const s = StyleSheet.create({
  card: { ...card, padding: 14, gap: 10 },
  row: { ...card, padding: 10 },
  said: { alignSelf: 'flex-end', backgroundColor: color.peach, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
});
