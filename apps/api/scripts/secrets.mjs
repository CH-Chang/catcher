import { randomBytes } from 'node:crypto';

export async function createSecrets() {
  const { privateKey } = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const { kty, crv, x, y, d } = await crypto.subtle.exportKey('jwk', privateKey);
  return `SESSION_SECRET=${randomBytes(32).toString('base64url')}\nVAPID_KEY='${JSON.stringify({ kty, crv, x, y, d })}'`;
}
