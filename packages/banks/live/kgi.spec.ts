import { expect, it } from 'vitest';
import { createKgiConnector } from '../src/kgi/connector';

it('reads the code from the real site', { timeout: 40_000 }, async () => {
  const { challenge } = await createKgiConnector((url, init) => fetch(url, init)).open();
  expect(challenge?.image).toMatch(/^data:image\/\w+;base64,.{200}/);
});
