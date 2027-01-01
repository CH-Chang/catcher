import { expect, it } from 'vitest';
import { createFirstConnector, readKey } from '../src/first/connector';

it('reads the code from the real site', { timeout: 40_000 }, async () => {
  const { challenge } = await createFirstConnector((url, init) => fetch(url, init)).open();
  expect(challenge?.image).toMatch(/^data:image\/\w+;base64,.{200}/);
});

it('reads the encryption key from the real site', { timeout: 40_000 }, async () => {
  const key = await readKey((url, init) => fetch(url, init), { cookies: {}, fields: {} });
  expect(key.Modulus).toMatch(/^[\da-f]{512}$/i);
});
