const publicKey = 'a8Fv9Lx2Qz7Wm3Tn6Yb4Kd1Jc0Hs5ErV';
const encoder = new TextEncoder();

const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));

export async function encryptText(text: string) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(publicKey), 'AES-CBC', false, ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(16));
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-CBC', iv }, key, encoder.encode(text)));
  return toBase64(Uint8Array.of(...iv, ...data)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

export const encodeBody = (body: object) => toBase64(encoder.encode(JSON.stringify(body)));
