import { expect, it } from 'vitest';
import { createChbConnector } from '../src/chb/connector';

it('reads the code from the real site', { timeout: 40_000 }, async () => {
  const { state, challenge } = await createChbConnector((url, init) => fetch(url, init)).open();
  expect(JSON.parse(state).cookies).toHaveProperty('JSESSIONID');
  expect(challenge?.image).toMatch(/^data:image\/\w+;base64,.{200}/);
});
