import { CatcherError, type BankConnector, type Outcome } from '@catcher/core';
import { request, type BankSession, type Fetch } from '../http/bank-session';
import { encryptPayload, type PublicKey } from './encryption';
import { isSignedIn, isSuccess, readCampaigns, readFields, readJson, readOutcome, readReply } from './pages';

const site = 'https://ccard.firstbank.com.tw/cmsweb';
const challengeLifetime = 3 * 60_000;
const hiddenBirthday = '請選擇年份請選擇日期';
const ajaxHeaders = { 'X-Requested-With': 'XMLHttpRequest' };

const restore = (state: string): BankSession => JSON.parse(state);

const call = async (fetch: Fetch, session: BankSession, path: string, form: Record<string, string> = {}, headers = {}) =>
  (await request(fetch, session, `${site}/${path}`, form, { ...ajaxHeaders, ...headers })).text();

export const readKey = async (fetch: Fetch, session: BankSession) =>
  readJson<PublicKey>(await call(fetch, session, 'Common/_RSAKey2048'));

export function createFirstConnector(fetch: Fetch): BankConnector {
  const list = async (session: BankSession) => {
    const html = (await request(fetch, session, `${site}/act/ca_login`)).text();
    if (!isSignedIn(html)) throw new CatcherError('session-expired', '與銀行的連線已過期');
    return { state: JSON.stringify({ ...session, fields: readFields(html) }), campaigns: readCampaigns(html) };
  };

  return {
    async open() {
      const session: BankSession = { cookies: {}, fields: {} };
      await request(fetch, session, `${site}/act/ca_index`);
      const { token, pic } = readJson<{ token: string; pic: string }>(await call(fetch, session, 'Common/getPicToken', { data: '' }));
      return {
        state: JSON.stringify({ ...session, fields: { token } }),
        challenge: {
          image: `data:image/jpeg;base64,${pic}`,
          length: 4,
          expiresAt: new Date(Date.now() + challengeLifetime).toISOString(),
        },
      };
    },

    async verify(state, { idNumber }, code) {
      const session = restore(state);
      const data = JSON.stringify({ token: session.fields.token, answer: code });
      const check = readJson<{ RETURNCODE: string }>(await call(fetch, session, 'Common/checkPicToken', { data }));
      if (!isSuccess(check.RETURNCODE)) throw new CatcherError('code-rejected', '驗證碼不正確');
      const jData = await encryptPayload(await readKey(fetch, session), { CustID: idNumber, Birthday: hiddenBirthday });
      const { RETURNCODE, RETURNDESC } = readReply(await call(fetch, session, 'act/sendCMSVRF0007', { jData }));
      if (!isSuccess(RETURNCODE)) throw new CatcherError('invalid', RETURNDESC || '身分證字號不正確');
      return list(session);
    },

    listCampaigns: (state) => list(restore(state)),

    async submit(state, campaignIds) {
      const session = restore(state);
      const { cardholder, token } = session.fields;
      const key = await readKey(fetch, session);
      const outcomes = new Set<Outcome>();
      for (const ActID of campaignIds) {
        const jData = await encryptPayload(key, { CustID: '', ActCustID: cardholder, ActID, Amount: '' });
        const form = { jData, ...(token && { __RequestVerificationToken: token }) };
        outcomes.add(readOutcome(readReply(await call(fetch, session, 'home/sendCMSTXN0014', form, { 'X-CMS-AJAX': 'Y' }))));
      }
      const [outcome] = outcomes;
      return { state: JSON.stringify(session), outcome: outcomes.size === 1 ? outcome : 'unconfirmed' };
    },
  };
}
