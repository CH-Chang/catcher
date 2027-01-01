import { CatcherError, type BankConnector } from '@catcher/core';
import { request, type BankSession, type Fetch } from '../http/bank-session';
import { readCampaigns, readLoginPage, readOutcome, readSystemId } from './pages';

const site = 'https://www.kgibank.com/creditcard/campaign';
const challengeLifetime = 3 * 60_000;

const restore = (state: string): BankSession => JSON.parse(state);

const signedIn = (session: BankSession, sysId: string, html: string) => ({
  state: JSON.stringify({ ...session, fields: { sysId } }),
  campaigns: readCampaigns(html),
});

export const createKgiConnector = (fetch: Fetch): BankConnector => ({
  async open() {
    const session: BankSession = { cookies: {}, fields: {} };
    const { image, fields } = readLoginPage((await request(fetch, session, `${site}/registrationlist`)).text());
    return {
      state: JSON.stringify({ ...session, fields }),
      challenge: { image, length: 6, expiresAt: new Date(Date.now() + challengeLifetime).toISOString() },
    };
  },

  async verify(state, { idNumber, birthday }, code) {
    const session = restore(state);
    const page = await request(fetch, session, `${site}/registrationlist`, {
      Identity: idNumber,
      Birthday: birthday.replaceAll('-', ''),
      CaptchaCode: code,
      Captcha: session.fields.captcha,
      __RequestVerificationToken: session.fields.token,
    });
    const sysId = readSystemId(page.text());
    if (!sysId) throw new CatcherError('code-rejected', '驗證碼或身分資料不正確');
    return signedIn(session, sysId, page.text());
  },

  async listCampaigns(state) {
    const session = restore(state);
    const html = (await request(fetch, session, `${site}/registrationdetail/`)).text();
    const sysId = readSystemId(html);
    if (!sysId) throw new CatcherError('session-expired', '與銀行的連線已過期');
    return signedIn(session, sysId, html);
  },

  async submit(state, campaignIds) {
    const session = restore(state);
    const form = new URLSearchParams(campaignIds.map((id) => ['campaignIds[]', id]));
    form.set('sysId', session.fields.sysId);
    const html = (await request(fetch, session, `${site}/registration/`, form)).text();
    return { state: JSON.stringify(session), outcome: readOutcome(html) };
  },
});
