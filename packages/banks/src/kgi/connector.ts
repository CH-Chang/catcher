import { CatcherError, type BankConnector } from '@catcher/core';
import { request, type BankSession, type Fetch } from '../http/bank-session';
import { isSignedIn, readCampaigns, readLoginPage, readOutcome, readRegistered, readRejection } from './pages';

const site = 'https://www.kgibank.com/creditcard/campaign';
const systemId = 'F02';
const challengeLifetime = 3 * 60_000;

const restore = (state: string): BankSession => JSON.parse(state);

async function findRegistered(fetch: Fetch, session: BankSession) {
  const query = new URLSearchParams({ keyword: '', registered: 'true', sysId: systemId });
  try {
    return readRegistered((await request(fetch, session, `${site}/registrationdetail/filter/?${query}`, {})).text());
  } catch {
    return [];
  }
}

async function list(fetch: Fetch, session: BankSession, html: string) {
  const registered = await findRegistered(fetch, session);
  const names = new Set(registered.map(({ name }) => name));
  const campaigns = [...readCampaigns(html).filter(({ name }) => !names.has(name)), ...registered];
  return { state: JSON.stringify(session), campaigns };
}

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
    const form = {
      Identity: idNumber,
      Birthday: birthday.replaceAll('-', ''),
      CaptchaCode: code,
      Captcha: session.fields.captcha,
      __RequestVerificationToken: session.fields.token,
    };
    const html = (await request(fetch, session, `${site}/registrationlist`, form)).text();
    if (!isSignedIn(html)) throw readRejection(html);
    return list(fetch, session, html);
  },

  async listCampaigns(state) {
    const session = restore(state);
    const html = (await request(fetch, session, `${site}/registrationdetail/`)).text();
    if (!isSignedIn(html)) throw new CatcherError('session-expired', '與銀行的連線已過期');
    return list(fetch, session, html);
  },

  async submit(state, campaignIds) {
    const session = restore(state);
    const form = new URLSearchParams(campaignIds.map((id) => ['campaignIds[]', id]));
    form.set('sysId', systemId);
    const html = (await request(fetch, session, `${site}/registration/`, form)).text();
    return { state: JSON.stringify(session), outcome: readOutcome(html) };
  },
});
