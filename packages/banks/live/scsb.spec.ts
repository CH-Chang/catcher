import { expect, it } from 'vitest';
import { createScsbConnector } from '../src/scsb/connector';

it('opens a session on the real site', { timeout: 40_000 }, async () => {
  const { state, challenge } = await createScsbConnector((url, init) => fetch(url, init)).open();
  expect(challenge).toBeNull();
  expect(JSON.parse(state).cookies).toHaveProperty('JSESSIONID');
});
