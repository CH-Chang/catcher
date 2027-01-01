export interface PublicKey {
  Exponent: string;
  Modulus: string;
}

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const keyLength = 16;
const encoder = new TextEncoder();

const toHex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

const randomText = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(keyLength)), (byte) => alphabet[byte % alphabet.length]).join('');

function power(base: bigint, exponent: bigint, modulus: bigint) {
  let result = 1n;
  let factor = base % modulus;
  for (let rest = exponent; rest > 0n; rest >>= 1n) {
    if (rest & 1n) result = (result * factor) % modulus;
    factor = (factor * factor) % modulus;
  }
  return result;
}

function encryptKey({ Exponent, Modulus }: PublicKey, text: string) {
  const message = encoder.encode(text);
  const size = Modulus.length / 2;
  const padding = crypto.getRandomValues(new Uint8Array(size - message.length - 3)).map((byte) => byte || 1);
  const block = Uint8Array.of(0, 2, ...padding, 0, ...message);
  return power(BigInt(`0x${toHex(block)}`), BigInt(`0x${Exponent}`), BigInt(`0x${Modulus}`))
    .toString(16)
    .padStart(Modulus.length, '0');
}

export async function encryptPayload(publicKey: PublicKey, payload: object) {
  const [secret, iv] = [randomText(), randomText()];
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), 'AES-CBC', false, ['encrypt']);
  const data = await crypto.subtle.encrypt({ name: 'AES-CBC', iv: encoder.encode(iv) }, key, encoder.encode(JSON.stringify(payload)));
  return JSON.stringify({
    data: btoa(String.fromCharCode(...new Uint8Array(data))),
    AESKey: encryptKey(publicKey, secret),
    AESIV: encryptKey(publicKey, iv),
  });
}
