import { CatcherError, type BankConnector } from '@catcher/core';
import { request, type BankSession, type Fetch } from '../http/bank-session';
import { encodeBody, encryptText } from './encryption';
import { isFull, readEvents, readJson, toCampaigns } from './replies';

interface CaptchaReply {
  captchaToken?: string;
  message?: string;
}

interface SignInReply {
  result: boolean;
  token?: string;
  message?: string;
}

const site = 'https://oi.landbank.com.tw/api';
const challengeLifetime = 3 * 60_000;
const unknownCardholder = 'idNum';

const restore = (state: string): BankSession => JSON.parse(state);

export function createLandbankConnector(fetch: Fetch): BankConnector {
  const post = async (session: BankSession, path: string, body: string, token?: string) =>
    (
      await request(fetch, session, `${site}/${path}`, body, {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
      })
    ).text();

  const call = (session: BankSession, path: string, body: object) =>
    post(session, `CardEventApply/${path}`, encodeBody(body), session.fields.token);

  const readLists = async (session: BankSession) => {
    const form = { customerId: session.fields.idNumber };
    const events = readEvents(await call(session, 'GetCardEventList', form));
    return { events, registry: readEvents(await call(session, 'GetRegistryEvent', form)) };
  };

  const list = async (session: BankSession) => {
    const { events, registry } = await readLists(session);
    return { state: JSON.stringify(session), campaigns: toCampaigns(events, registry) };
  };

  return {
    async open() {
      const session: BankSession = { cookies: {}, fields: {} };
      const reply = await request(fetch, session, `${site}/SysCaptcha?${Date.now()}`);
      const { filePath, code } = readJson<{ filePath: string; code: string }>(reply.text());
      return {
        state: JSON.stringify({ ...session, fields: { captcha: code } }),
        challenge: {
          image: `data:image/gif;base64,${filePath}`,
          length: 4,
          expiresAt: new Date(Date.now() + challengeLifetime).toISOString(),
        },
      };
    },

    async verify(state, { idNumber, birthday }, code) {
      const session = restore(state);
      const { captcha } = session.fields;
      const check = JSON.stringify({ captchaId: captcha, CustomerId: await encryptText(idNumber) });
      const { captchaToken, message } = readJson<CaptchaReply>(await post(session, `SysCaptcha/${await encryptText(code)}`, check));
      if (!captchaToken) throw new CatcherError('code-rejected', message || '驗證碼不正確');
      const body = encodeBody({
        rqBody: { idNum: idNumber, isSecondaryCardAllowed: false, birthDay: birthday.replaceAll('-', '') },
        verifyLogInfo: { processType: 'CA10', relatedApOnlineKey: '' },
      });
      const path = `CardAuth/VerifiedLoginbybirth/${captcha}/${encodeURIComponent(code)}`;
      const reply = readJson<SignInReply>(await post(session, path, body, captchaToken));
      if (!reply.result || !reply.token) {
        const reason = reply.message === unknownCardholder ? '土地銀行查不到這位正卡持卡人' : reply.message;
        throw new CatcherError('invalid', reason || '身分資料不正確');
      }
      return list({ ...session, fields: { token: reply.token, idNumber } });
    },

    listCampaigns: (state) => list(restore(state)),

    async submit(state, campaignIds) {
      const session = restore(state);
      const isChosen = ({ eventId }: { eventId: string | number }) => campaignIds.includes(String(eventId));
      const chosen = (await readLists(session)).events.filter(isChosen);
      const customerId = session.fields.idNumber;
      await call(session, 'SaveEvent', chosen.map(({ eventId }) => ({ eventId, customerId, giftId: null })));
      const { events, registry } = await readLists(session);
      const registered = registry.filter(isChosen).length;
      if (registered === campaignIds.length) return { state: JSON.stringify(session), outcome: 'registered' };
      const isAllFull = registered === 0 && chosen.length > 0 && events.filter(isChosen).every(isFull);
      return { state: JSON.stringify(session), outcome: isAllFull ? 'full' : 'unconfirmed' };
    },
  };
}
