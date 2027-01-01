import { expect, it } from 'vitest';
import { createHncbConnector } from '../src/hncb/connector';

it('lists campaigns and reads a code from the real site', { timeout: 60_000 }, async () => {
  const connector = createHncbConnector(async (url, init) =>
    url.includes('chkRegisted') ? new Response('1') : fetch(url, init),
  );
  const opened = await connector.open();
  const { state, campaigns } = await connector.listCampaigns(opened.state);
  expect(campaigns.every(({ name }) => name && !name.includes('\ufffd'))).toBe(true);
  const open = campaigns.find(({ opensAt, upcoming }) => !opensAt && !upcoming)!;
  const { challenge } = await connector.challenge!(state, open.id);
  expect(challenge?.image).toMatch(/^data:image\/png;base64,/);
});
