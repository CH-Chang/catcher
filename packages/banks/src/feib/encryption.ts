import { CatcherError } from '@catcher/core';

const hashes: Record<string, string> = { '1': 'SHA-1', '2': 'SHA-256' };

const fromBase64 = (value: string) => Uint8Array.from(atob(value), (character) => character.charCodeAt(0));

export async function encryptIdentity(mode: string, publicKey: string, identity: { idNo: string; birthday: string }) {
  const plain = JSON.stringify(identity);
  if (mode === '0') return plain;
  const hash = hashes[mode];
  if (!hash) throw new CatcherError('page-changed', '遠東商銀的登錄頁面已經變更');
  const algorithm = { name: 'RSA-OAEP', hash };
  const key = await crypto.subtle.importKey('spki', fromBase64(publicKey), algorithm, false, ['encrypt']);
  const encrypted = await crypto.subtle.encrypt(algorithm, key, new TextEncoder().encode(plain));
  return btoa(String.fromCharCode(...new Uint8Array(encrypted)));
}
