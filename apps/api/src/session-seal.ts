import { CatcherError, type SessionSeal } from '@catcher/core';
import { base64url } from 'jose';

const lifetime = 15 * 60_000;
const ivLength = 12;

export function createSessionSeal(secret: string, now = Date.now): SessionSeal {
  const encoder = new TextEncoder();
  const key = crypto.subtle
    .digest('SHA-256', encoder.encode(`catcher-bank-session:${secret}`))
    .then((digest) => crypto.subtle.importKey('raw', digest, 'AES-GCM', false, ['encrypt', 'decrypt']));
  const algorithm = (iv: Uint8Array<ArrayBuffer>, context: string) => ({
    name: 'AES-GCM',
    iv,
    additionalData: encoder.encode(context),
  });

  return {
    async close(state, context) {
      const iv = crypto.getRandomValues(new Uint8Array(ivLength));
      const body = encoder.encode(JSON.stringify({ state, expiresAt: now() + lifetime }));
      const sealed = new Uint8Array(await crypto.subtle.encrypt(algorithm(iv, context), await key, body));
      return `${base64url.encode(iv)}.${base64url.encode(sealed)}`;
    },
    async open(sealed, context) {
      const expired = new CatcherError('session-expired', '與銀行的連線已過期');
      try {
        const [iv, body] = sealed.split('.').map((part) => new Uint8Array(base64url.decode(part)));
        const plain = await crypto.subtle.decrypt(algorithm(iv, context), await key, body);
        const { state, expiresAt } = JSON.parse(new TextDecoder().decode(plain));
        if (expiresAt > now()) return state;
      } catch {
        throw expired;
      }
      throw expired;
    },
  };
}
