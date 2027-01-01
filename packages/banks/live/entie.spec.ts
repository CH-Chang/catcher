import { expect, it } from 'vitest';
import { createEntieConnector } from '../src/entie/connector';

it('reads the public list from the real site', { timeout: 40_000 }, async () => {
  const { challenge } = await createEntieConnector((url, init) => fetch(url, init)).open();
  expect(challenge?.image).toMatch(/^data:image\/svg\+xml/);
});
