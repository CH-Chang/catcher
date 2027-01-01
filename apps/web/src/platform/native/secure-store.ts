import type { Platform } from '@catcher/client';
import type { KeyValueStorage } from '@catcher/storage/key-value';

export interface SecureStore {
  read(entry: { name: string }): Promise<{ value?: string }>;
  write(entry: { name: string; value: string }): Promise<unknown>;
  remove(entry: { name: string }): Promise<unknown>;
}

const identity = 'identity';

export const createSecureStorage = (store: SecureStore): KeyValueStorage => ({
  getItem: async (name) => (await store.read({ name })).value ?? null,
  setItem: (name, value) => store.write({ name, value }),
});

export const createSecureVault = (store: SecureStore): Platform['vault'] => ({
  async read() {
    const { value } = await store.read({ name: identity });
    return value ? JSON.parse(value) : null;
  },
  async save(input) {
    await store.write({ name: identity, value: JSON.stringify(input) });
  },
  async clear() {
    await store.remove({ name: identity });
  },
});
