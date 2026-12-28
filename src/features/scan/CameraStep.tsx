import { CameraView, useCameraPermissions } from 'expo-camera';
import { File } from 'expo-file-system';
import { decode } from 'jpeg-js';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { color, font, type } from '@/core/theme';
import { Art, Button, Chips, Icon, Page, RoundButton } from '@/shared/ui';

import { BLUR_BELOW, sharpness } from './blur';
import { MAX_PHOTOS } from './reading';

export type Photo = { uri: string; base64: string };

type Props = {
  photos: Photo[];
  onPhoto: (photo: Photo) => void;
  onUndo: () => void;
  onDone: () => void;
  onType: () => void;
  prescription: boolean;
  onKind: (kind: 'medicine' | 'prescription') => void;
};

/** Longest side 1600: small enough to send, large enough to read the print on a strip. */
async function shrink(uri: string, width: number, height: number): Promise<Photo> {
  const context = ImageManipulator.manipulate(uri);
  if (Math.max(width, height) > 1600) context.resize(width > height ? { width: 1600 } : { height: 1600 });
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: true });
  return { uri: saved.uri, base64: saved.base64! };
}

/** Looks at a smaller copy, which is quick to open. A photo that can't be checked is let through. */
async function isBlurred({ uri }: Photo) {
  try {
    const image = await ImageManipulator.manipulate(uri).resize({ width: 640 }).renderAsync();
    const small = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.9, base64: true });
    new File(small.uri).delete();
    const bytes = Uint8Array.from(atob(small.base64!), (c) => c.charCodeAt(0));
    const { data, width, height } = decode(bytes, { useTArray: true });
    return sharpness(data, width, height) < BLUR_BELOW;
  } catch {
    return false;
  }
}

export function CameraStep({ photos, onPhoto, onUndo, onDone, onType, prescription, onKind }: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const insets = useSafeAreaInsets();
  // Assume the free service until the server says otherwise.
  const [free, setFree] = useState(true);
  useEffect(() => {
    fetch('/api/scan')
      .then((res) => res.json())
      .then((body) => setFree(body.free !== false))
      .catch(() => {});
  }, []);

  if (!permission) return null;

  // The tab bar is hidden while scanning, so this is the way out.
  const close = () => {
    router.setParams({ kind: '' });
    router.navigate('/');
  };
  const kinds = (
    <Chips value={prescription ? 'prescription' : 'medicine'} onChange={onKind}
      options={[['medicine', 'Medicine'], ['prescription', 'Prescription']]} />
  );

  if (!permission.granted) {
    return (
      <Page tone="aqua" centered heroHeight={420}
        header={
          <>
            <Art name="phone" height={300} />
            <View style={[s.close, { top: insets.top + 10 }]}><RoundButton icon="close" label="Close" light onPress={close} /></View>
          </>
        }>
        <Text accessibilityRole="header" style={type.heading}>Camera access is off</Text>
        <Text style={type.lead}>Allow the camera to take a photo, or type the medicines in.</Text>
        {kinds}
        <View style={s.bottom}>
          {permission.canAskAgain ? (
            <Button title="Allow camera" onPress={requestPermission} />
          ) : (
            <Button title="Open phone settings" onPress={() => Linking.openSettings()} />
          )}
          <Button title="Type it in" variant="soft" onPress={onType} />
        </View>
      </Page>
    );
  }

  const full = photos.length >= MAX_PHOTOS;
  const take = async () => {
    setBusy(true);
    setError('');
    try {
      const shot = await camera.current!.takePictureAsync({ quality: 0.8 });
      const photo = await shrink(shot.uri, shot.width, shot.height);
      // Only the smaller copy is used.
      new File(shot.uri).delete();
      if (await isBlurred(photo)) {
        const drop = () => new File(photo.uri).delete();
        // The check can be wrong, so the user may keep the photo.
        Alert.alert('This photo looks blurred', 'Hold the phone still, use good light and avoid shine.', [
          { text: 'Use it anyway', onPress: () => onPhoto(photo) },
          { text: 'Take it again', onPress: drop },
        ], { cancelable: false });
      } else onPhoto(photo);
    } catch {
      setError('That photo didn’t work. Please try again.');
    }
    setBusy(false);
  };

  const last = photos.at(-1);
  return (
    <View style={s.screen}>
      <StatusBar style="light" />
      <View style={s.fill}>
        <CameraView ref={camera} style={StyleSheet.absoluteFill} facing="back" onCameraReady={() => setReady(true)}
          onMountError={() => setError('The camera didn’t start. You can type it in instead.')} />
        <View pointerEvents="none" style={[s.frame, { top: insets.top + 76 }]}>
          {[s.topLeft, s.topRight, s.bottomLeft, s.bottomRight].map((at, i) => <View key={i} style={[s.corner, at]} />)}
        </View>
        <View style={[s.close, { top: insets.top + 10 }]}><RoundButton icon="close" label="Close" onPress={close} /></View>
        <View style={[s.kinds, { top: insets.top + 11 }]}>{kinds}</View>
      </View>
      <View style={[s.panel, { paddingBottom: insets.bottom + 8 }]}>
        <View>
          <Text style={s.tip}>{prescription ? 'Fit the whole page' : 'Show the side with the expiry date'}</Text>
          <Text style={[type.small, s.center]}>
            {error || (full ? `${MAX_PHOTOS} photos is the most for one go. Tap Done.`
              : free ? 'Hold still and tap the button. Photos go to a free AI service, which may keep or learn from them.'
              : `Hold still and tap the button. Photos are sent to an AI service to read the ${prescription ? 'names' : 'label'}.`)}
          </Text>
        </View>
        <View style={s.controls}>
          <View style={s.side}>
            {last && (
              <Pressable accessibilityRole="button" accessibilityLabel="Remove the last photo" onPress={onUndo}
                disabled={busy} style={s.thumbRow}>
                <Image source={{ uri: last.uri }} style={s.thumb} />
                <Text style={s.count}>{photos.length}</Text>
                <Icon name="close" size={18} tint={color.muted} />
              </Pressable>
            )}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Take photo" onPress={take}
            disabled={!ready || busy || full} style={[s.shutter, (!ready || full) && s.dim]}>
            {busy && <ActivityIndicator color={color.ink} />}
          </Pressable>
          <View style={s.side}>
            {!!photos.length && <Button title="Done" onPress={onDone} disabled={busy} />}
          </View>
        </View>
        <Button title="Type it in" variant="link" onPress={onType} />
      </View>
    </View>
  );
}

const corner = 5;

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.camera },
  fill: { flex: 1 },
  close: { position: 'absolute', left: 20 },
  kinds: { position: 'absolute', left: 80, right: 14, alignItems: 'center' },
  frame: { position: 'absolute', left: 34, right: 34, bottom: 56 },
  corner: { position: 'absolute', width: 44, height: 44, borderColor: color.accent },
  topLeft: { left: 0, top: 0, borderLeftWidth: corner, borderTopWidth: corner, borderTopLeftRadius: 18 },
  topRight: { right: 0, top: 0, borderRightWidth: corner, borderTopWidth: corner, borderTopRightRadius: 18 },
  bottomLeft: { left: 0, bottom: 0, borderLeftWidth: corner, borderBottomWidth: corner, borderBottomLeftRadius: 18 },
  bottomRight: { right: 0, bottom: 0, borderRightWidth: corner, borderBottomWidth: corner, borderBottomRightRadius: 18 },
  panel: { backgroundColor: color.surface, paddingTop: 20, paddingHorizontal: 22, gap: 12, marginTop: -32,
    borderTopLeftRadius: 32, borderTopRightRadius: 32 },
  tip: { fontFamily: font.semibold, fontSize: 21, color: color.ink, textAlign: 'center' },
  center: { textAlign: 'center' },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  side: { flex: 1 },
  thumbRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  thumb: { width: 52, height: 52, borderRadius: 16, backgroundColor: color.mint },
  count: { fontFamily: font.semibold, fontSize: 20, color: color.ink },
  shutter: { width: 84, height: 84, borderRadius: 42, backgroundColor: color.accent, borderWidth: 6,
    borderColor: color.peach, alignItems: 'center', justifyContent: 'center' },
  bottom: { marginTop: 'auto', gap: 10 },
  dim: { opacity: 0.5 },
});
