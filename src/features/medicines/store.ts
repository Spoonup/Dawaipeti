// The only place medicines are read or written. Swap this file to move to a cloud database.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import { useEffect, useSyncExternalStore } from 'react';

import type { Fields, Medicine } from './medicine';

const KEY = 'medicines';
const photos = () => new Directory(Paths.document, 'photos');

// ponytail: one list per phone, not per account, rewritten whole on each change. Fine for a home's
// few hundred medicines; key by user id when syncing to a server.
let state: { list: Medicine[] | null; failed: boolean } = { list: null, failed: false };
let loading: Promise<void> | undefined;
const listeners = new Set<() => void>();

function set(next: typeof state) {
  state = next;
  listeners.forEach((l) => l());
}

function load() {
  loading ??= AsyncStorage.getItem(KEY)
    .then((raw) => set({ list: raw ? JSON.parse(raw) : [], failed: false }))
    .catch((e) => {
      loading = undefined;
      set({ list: null, failed: true });
      throw e; // never write over a list we could not read
    });
  return loading;
}

async function change(edit: (list: Medicine[]) => Medicine[]) {
  await load();
  const before = state.list!;
  const after = edit(before);
  set({ list: after, failed: false });
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(after));
  } catch (e) {
    set({ list: before, failed: false });
    throw e;
  }
}

export function useMedicines() {
  useEffect(() => {
    load().catch(() => {});
  }, []);
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
  );
}

export const photoUri = (name: string) => new File(photos(), name).uri;

export async function addMedicines(items: (Fields & { photoUri?: string })[]) {
  const added: Medicine[] = [];
  const copies: File[] = [];
  try {
    for (const { photoUri: from, ...fields } of items) {
      const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
      let photo: string | null = null;
      if (from) {
        photos().create({ idempotent: true, intermediates: true });
        photo = `${id}.jpg`;
        const copy = new File(photos(), photo);
        copies.push(copy);
        await new File(from).copy(copy);
      }
      added.push({ ...fields, id, photo });
    }
    await change((list) => [...added, ...list]);
  } catch (e) {
    // Nothing was saved, so these copies belong to no medicine; a retry copies them again.
    for (const copy of copies) {
      try {
        if (copy.exists) copy.delete();
      } catch {
        // The first error is the one worth reporting.
      }
    }
    throw e;
  }
}

export const updateMedicine = (id: string, fields: Partial<Fields>) =>
  change((list) => list.map((m) => (m.id === id ? { ...m, ...fields } : m)));

export async function removeMedicine(id: string) {
  const photo = state.list?.find((m) => m.id === id)?.photo;
  await change((list) => list.filter((m) => m.id !== id));
  if (photo) {
    const file = new File(photos(), photo);
    if (file.exists) file.delete();
  }
}

export async function clearMedicines() {
  await AsyncStorage.removeItem(KEY);
  if (photos().exists) photos().delete();
  set({ list: [], failed: false });
}
