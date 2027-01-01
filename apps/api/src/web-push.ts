import type { PushResult } from '@catcher/core';
import { base64url, importJWK, SignJWT, type JWK } from 'jose';

const pushHosts = [
  'fcm.googleapis.com',
  'updates.push.services.mozilla.com',
  'web.push.apple.com',
  '.notify.windows.com',
  '.push.apple.com',
];

export function isPushEndpoint(value: string) {
  if (!URL.canParse(value)) return false;
  const { protocol, hostname, port } = new URL(value);
  return (
    protocol === 'https:' &&
    !port &&
    pushHosts.some((host) => (host.startsWith('.') ? hostname.endsWith(host) : hostname === host))
  );
}

export function createWebPush(serializedKey: string, subject: string) {
  const jwk: JWK = JSON.parse(serializedKey);
  const publicKey = base64url.encode(new Uint8Array([4, ...base64url.decode(jwk.x!), ...base64url.decode(jwk.y!)]));

  async function push(endpoint: string): Promise<PushResult> {
    try {
      const token = await new SignJWT()
        .setProtectedHeader({ alg: 'ES256', typ: 'JWT' })
        .setAudience(new URL(endpoint).origin)
        .setExpirationTime('1h')
        .setSubject(subject)
        .sign(await importJWK(jwk, 'ES256'));
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { Authorization: `vapid t=${token}, k=${publicKey}`, TTL: '300', Urgency: 'high' },
        signal: AbortSignal.timeout(10_000),
      });
      if (response.status === 404 || response.status === 410) return 'gone';
      return response.ok ? 'sent' : 'failed';
    } catch {
      return 'failed';
    }
  }

  return { publicKey, push };
}
