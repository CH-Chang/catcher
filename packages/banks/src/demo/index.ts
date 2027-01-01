import { CatcherError, sleep, type BankConnector, type BankInfo, type Campaign } from '@catcher/core';
import { createCode, drawCode } from '../draw-code';

export const demo: BankInfo = {
  id: 'demo',
  code: '000',
  name: '示範銀行',
  registrationUrl: 'https://example.com/',
};

const day = 86_400_000;

const openCampaigns: Campaign[] = ['日本旅遊消費加碼 5%', '指定網購滿額贈', '保費 12 期零利率', '超市週末加碼 3%'].map(
  (name, index) => ({ id: String(index + 1), name, registered: false }),
);

const listDemoCampaigns = (): Campaign[] => [
  ...openCampaigns,
  { id: '5', name: '年節限量加碼', registered: false, opensAt: new Date((Math.ceil(Date.now() / day) * 24 + 2) * 3_600_000).toISOString() },
];

const respond = async (latency: number, failureRate = 0) => {
  await sleep(latency * (0.7 + Math.random() * 0.6));
  if (Math.random() < failureRate) throw new CatcherError('timeout', '銀行沒有在時間內回應');
};

export const createDemoConnector = (latency = 1_200, failureRate = 0.3): BankConnector => ({
  async open() {
    await respond(latency);
    const code = createCode(4);
    return {
      state: code,
      challenge: { image: drawCode(code), length: 4, expiresAt: new Date(Date.now() + 180_000).toISOString() },
    };
  },
  async verify(state, _identity, code) {
    await respond(latency);
    if (code !== state) throw new CatcherError('code-rejected', '驗證碼不正確');
    return { state, campaigns: listDemoCampaigns() };
  },
  async listCampaigns(state) {
    await respond(latency, failureRate);
    return { state, campaigns: listDemoCampaigns() };
  },
  async submit(state) {
    await respond(latency, failureRate);
    return { state, outcome: 'registered' };
  },
});
