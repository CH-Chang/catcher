import { expect, it } from 'vitest';
import { createTcbConnector } from '../src/tcb/connector';

it('reads a code from the real site and is asked for an id number', { timeout: 60_000 }, async () => {
  const connector = createTcbConnector(fetch);
  const { state } = await connector.open();
  const { challenge } = await connector.challenge!(state, '');
  expect(challenge?.image).toMatch(/^data:image\/jpeg;base64,/);
  await expect(connector.verify(state, { idNumber: ' ', birthday: '' }, '')).rejects.toThrow('請輸入正確身分證');
});
