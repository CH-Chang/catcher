import { expect, it } from 'vitest';
import { createLandbankConnector } from '../src/landbank/connector';

it('reads the code from the real site', { timeout: 40_000 }, async () => {
  const { challenge } = await createLandbankConnector((url, init) => fetch(url, init)).open();
  expect(challenge?.image).toMatch(/^data:image\/\w+;base64,.{200}/);
});
