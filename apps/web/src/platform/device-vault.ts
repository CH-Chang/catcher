import type { Platform } from '@catcher/client';
import type { Identity } from '@catcher/core';

interface Sealed {
  key: CryptoKey;
  iv: Uint8Array<ArrayBuffer>;
  body: ArrayBuffer;
}

const storeName = 'vault';
const entry = 'identity';

const settle = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

async function useStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>) {
  const opening = indexedDB.open('catcher', 1);
  opening.onupgradeneeded = () => opening.result.createObjectStore(storeName);
  const database = await settle(opening);
  try {
    const transaction = database.transaction(storeName, mode);
    const completed = new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error);
    });
    const [result] = await Promise.all([settle(run(transaction.objectStore(storeName))), completed]);
    return result;
  } finally {
    database.close();
  }
}

export const deviceVault: Platform['vault'] = {
  async read() {
    const sealed = await useStore<Sealed | undefined>('readonly', (store) => store.get(entry));
    if (!sealed) return null;
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: sealed.iv }, sealed.key, sealed.body);
    return JSON.parse(new TextDecoder().decode(plain)) as Identity;
  },
  async save(identity) {
    const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const plain = new TextEncoder().encode(JSON.stringify(identity));
    const body = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain);
    await useStore('readwrite', (store) => store.put({ key, iv, body }, entry));
  },
  async clear() {
    await useStore('readwrite', (store) => store.delete(entry));
  },
};
