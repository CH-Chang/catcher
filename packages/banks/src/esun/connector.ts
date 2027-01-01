import { CatcherError, type BankConnector } from '@catcher/core';
import { request, type BankSession, type Fetch } from '../http/bank-session';
import { isAccepted, isLoginPage, isSignedIn, readCampaigns } from './pages';

const site = 'https://card.esunbank.com.tw/EsunCreditweb';
const challengeLifetime = 3 * 60_000;

const emptyFields = Object.fromEntries(
  ['CANO', 'EXMY', 'CVC2', 'MBLPN', 'CHNM', 'BIZID', 'CAType', 'supsn', 'notifysn', 'mailsn', 'isExchange', 'cleanBotpSession'].map(
    (name) => [name, ''],
  ),
);

const restore = (state: string): BankSession => JSON.parse(state);

export const createEsunConnector = (fetch: Fetch): BankConnector => ({
  async open() {
    const session: BankSession = { cookies: {}, fields: {} };
    const page = await request(fetch, session, `${site}/txnservice/identify?PRJCD=ALLACTIV`);
    if (!isLoginPage(page.text())) throw new CatcherError('page-changed', '玉山銀行的登錄頁面已經變更');
    const image = await request(fetch, session, `${site}/txnproc/genCaptcha?${Date.now()}`);
    return {
      state: JSON.stringify(session),
      challenge: { image: image.dataUrl(), length: 5, expiresAt: new Date(Date.now() + challengeLifetime).toISOString() },
    };
  },

  async verify(state, { idNumber, birthday }, code) {
    const session = restore(state);
    const page = await request(fetch, session, `${site}/txnservice/identify`, {
      ...emptyFields,
      PRJCD: 'ALLACTIV',
      CHID: idNumber,
      DTBR: birthday.replaceAll('-', ''),
      nCaptcha: code,
      nAgreement: 'Y',
      nPersonalDataUse: 'Y',
      funcid: 'IdentifySubmit',
      isAPYCRD: 'N',
      step: 'O',
    });
    const html = page.text();
    if (isSignedIn(html)) return { state: JSON.stringify(session), campaigns: readCampaigns(html) };
    throw isLoginPage(html)
      ? new CatcherError('code-rejected', '驗證碼或身分資料不正確')
      : new CatcherError('page-changed', '玉山銀行需要其他驗證，請到官方頁面登錄');
  },

  async listCampaigns(state) {
    const session = restore(state);
    const page = await request(fetch, session, `${site}/txnservice/Activity/qryIntegrate`, { section: 'activitySection' });
    if (!isSignedIn(page.text())) throw new CatcherError('session-expired', '與銀行的連線已過期');
    return { state: JSON.stringify(session), campaigns: readCampaigns(page.text()) };
  },

  async submit(state, campaignIds) {
    const session = restore(state);
    let accepted = 0;
    for (const loginId of campaignIds) {
      const reply = await request(fetch, session, `${site}/txnservice/Activity/doLoginActivity`, { loginId });
      if (isAccepted(reply.text())) accepted += 1;
    }
    return { state: JSON.stringify(session), outcome: accepted === campaignIds.length ? 'registered' : 'unconfirmed' };
  },
});
