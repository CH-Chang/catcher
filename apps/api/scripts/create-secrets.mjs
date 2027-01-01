import { randomBytes } from 'node:crypto';

const { privateKey } = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const jwk = await crypto.subtle.exportKey('jwk', privateKey);

console.log(`SESSION_SECRET=${randomBytes(32).toString('base64url')}`);
console.log(`VAPID_KEY='${JSON.stringify({ kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y, d: jwk.d })}'`);
