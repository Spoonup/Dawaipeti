import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

// The two phone-only modules are replaced by fakes that keep "files" in a set.
const fakes: Record<string, string> = {
  '@react-native-async-storage/async-storage': `export default {
    getItem: async () => null,
    setItem: async () => { if (globalThis.full) throw new Error('full'); },
  };`,
  'expo-file-system': `const files = (globalThis.files = new Set());
    export const Paths = { document: 'doc' };
    export class Directory { constructor(...p) { this.uri = p.join('/'); } create() {} }
    export class File {
      constructor(...p) { this.uri = p.map((x) => x.uri ?? x).join('/'); }
      get exists() { return files.has(this.uri); }
      async copy(to) { files.add(to.uri); }
      delete() { files.delete(this.uri); }
    }`,
};
registerHooks({
  resolve: (specifier, context, next) => fakes[specifier]
    ? { url: `data:text/javascript,${encodeURIComponent(fakes[specifier])}`, shortCircuit: true }
    : next(specifier, context),
});

test('a failed save leaves no copied photos behind', async () => {
  const { addMedicines } = await import('./store.ts');
  const phone = globalThis as unknown as { full: boolean; files: Set<string> };
  const item = { name: 'Dolo', strength: '', expiry: null, quantity: null, photoUri: 'cache/a.jpg' };

  phone.full = true;
  await assert.rejects(addMedicines([item, item]), /full/);
  assert.equal(phone.files.size, 0);

  phone.full = false;
  await addMedicines([item]);
  assert.equal(phone.files.size, 1);
});
