import { expect, it } from 'vitest';
import { createMegaConnector } from '../src/mega/connector';

it('lists campaigns and reads a code from the real site', { timeout: 60_000 }, async () => {
  let requests = 0;
  const connector = createMegaConnector((url, init) => {
    requests += 1;
    return fetch(url, init);
  });
  const opened = await connector.open();
  expect(opened.challenge).toBeNull();
  const { state, campaigns } = await connector.listCampaigns(opened.state);
  expect(requests).toBeLessThan(50);
  const open = campaigns.find(({ opensAt, upcoming }) => !opensAt && !upcoming)!;
  const { challenge } = await connector.challenge!(state, open.id);
  expect(challenge?.image).toMatch(/^data:image\/svg\+xml;base64,/);
});
