import { CatcherError, type BankConnector } from '@catcher/core';
import { request, type BankSession, type Fetch } from '../http/bank-session';
import { encryptIdentity } from './encryption';
import { isSignedIn, readCampaigns, readLoginFields, readOutcome } from './pages';

const site = 'https://ecard.feib.com.tw/ActivityPromotion';
const challengeLifetime = 3 * 60_000;

const restore = (state: string): BankSession => JSON.parse(state);

export const createFeibConnector = (fetch: Fetch): BankConnector => ({
  async open() {
    const session: BankSession = { cookies: {}, fields: {} };
    const page = await request(fetch, session, `${site}/index.do`);
    session.fields = readLoginFields(page.text());
    const image = await request(fetch, session, `${site}/captcha.do?t=${Date.now()}`);
    return {
      state: JSON.stringify(session),
      challenge: {
        image: image.dataUrl(),
        length: 4,
        expiresAt: new Date(Date.now() + challengeLifetime).toISOString(),
      },
    };
  },

  async verify(state, { idNumber, birthday }, code) {
    const session = restore(state);
    const { keyId, pubKey, encMode } = session.fields;
    const encData = await encryptIdentity(encMode, pubKey, {
      idNo: idNumber,
      birthday: birthday.slice(5).replace('-', ''),
    });
    const page = await request(fetch, session, `${site}/login.do`, { captcha: code, agree: '1', keyId, encMode, encData });
    const html = page.text();
    if (!isSignedIn(html)) throw new CatcherError('code-rejected', '驗證碼或身分資料不正確');
    return { state: JSON.stringify({ ...session, fields: {} }), campaigns: readCampaigns(html) };
  },

  async listCampaigns(state) {
    const session = restore(state);
    const html = (await request(fetch, session, `${site}/index.do`)).text();
    if (!isSignedIn(html)) throw new CatcherError('session-expired', '與銀行的連線已過期');
    return { state: JSON.stringify(session), campaigns: readCampaigns(html) };
  },

  async submit(state, campaignIds) {
    const session = restore(state);
    const form = new URLSearchParams(campaignIds.map((id) => ['event_ids', id]));
    const html = (await request(fetch, session, `${site}/save.do`, form)).text();
    return { state: JSON.stringify(session), outcome: readOutcome(html) };
  },
});
