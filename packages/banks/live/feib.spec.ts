import { expect, it } from 'vitest';
import { createFeibConnector } from '../src/feib/connector';

it('reads the login page and the code from the real site', { timeout: 40_000 }, async () => {
  const { state, challenge } = await createFeibConnector((url, init) => fetch(url, init)).open();
  expect(JSON.parse(state).fields).toMatchObject({ keyId: expect.any(String), pubKey: expect.any(String) });
  expect(challenge?.image).toMatch(/^data:image\/\w+;base64,.{200}/);
});
