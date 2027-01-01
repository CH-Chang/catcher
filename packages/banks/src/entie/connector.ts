import { CatcherError, type BankConnector, type Campaign } from '@catcher/core';
import { createCode, drawCode } from '../draw-code';
import { request, type BankSession, type Fetch } from '../http/bank-session';
import { taipeiTime } from '../http/taipei-time';
import { entie } from './info';

export interface EntieOption {
  P01: string;
  P02: string;
  P03: string;
  P04: string;
  P06?: string;
  P09: string;
  P11: string;
}

interface Receipt {
  D05: string;
}

const site = 'https://www.entiebank.com.tw/rest';
const headers = { 'X-Requested-With': 'XMLHttpRequest', Referer: entie.registrationUrl };
const succeeded = 'S101';
const codeLength = 6;
const codeLifetime = 2 * 60_000;
const submitLimit = 16;
const day = 86_400_000;

const isRegistered = ({ P06 }: EntieOption) => P06 === 'Y';
const isFull = ({ P11 }: EntieOption) => P11 === 'Y';

const startOfDay = (date: string) =>
  taipeiTime(Number(date.slice(0, -4)) + 1911, date.slice(-4, -2), date.slice(-2)).getTime();

function readReply<T>(text: string): T {
  let reply: { status?: string; data?: string; msg?: string };
  try {
    reply = JSON.parse(text);
    if (reply.status === succeeded && reply.data) return JSON.parse(decodeURI(atob(reply.data)));
  } catch {
    throw new CatcherError('page-changed', '安泰銀行的登錄頁面已經變更');
  }
  throw new CatcherError('invalid', reply.msg || '安泰銀行沒有接受這次查詢');
}

const keepErrorReplies =
  (fetch: Fetch): Fetch =>
  async (url, init) => {
    const response = await fetch(url, init);
    const isReply = response.headers.get('Content-Type')?.includes('json');
    if (response.ok || !isReply) return response;
    return { status: 200, ok: true, headers: response.headers, arrayBuffer: () => response.arrayBuffer() };
  };

export function toCampaigns(options: EntieOption[], now = Date.now()): Campaign[] {
  return options
    .filter((option) => isRegistered(option) || (!isFull(option) && now < startOfDay(option.P03) + day))
    .map((option) => {
      const opening = startOfDay(option.P02);
      return {
        id: option.P01,
        name: `${option.P09} ${option.P04}`,
        registered: isRegistered(option),
        ...(options.some(({ P01, P09 }) => P09 === option.P09 && P01 !== option.P01) && { exclusiveGroup: option.P09 }),
        ...(opening > now && { opensAt: new Date(opening).toISOString() }),
      };
    });
}

export function createEntieConnector(fetch: Fetch): BankConnector {
  const call = async <T>(session: BankSession, path: string, form?: object) =>
    readReply<T>(
      (
        await request(
          keepErrorReplies(fetch),
          session,
          `${site}/${path}`,
          form && { data: btoa(encodeURI(JSON.stringify(form))) },
          headers,
        )
      ).text(),
    );

  const readOptions = (session: BankSession) => {
    const { id, birthday } = session.fields;
    return call<EntieOption[]>(session, 'CCN100', { id, birthday });
  };

  const list = async (session: BankSession) => {
    const campaigns = toCampaigns(await readOptions(session));
    return { state: JSON.stringify(session), campaigns };
  };

  return {
    async open() {
      const session: BankSession = { cookies: {}, fields: { code: createCode(codeLength) } };
      await call(session, 'CCN101');
      return {
        state: JSON.stringify(session),
        challenge: {
          image: drawCode(session.fields.code),
          length: codeLength,
          expiresAt: new Date(Date.now() + codeLifetime).toISOString(),
        },
      };
    },

    async verify(state, { idNumber, birthday }, code) {
      const session: BankSession = JSON.parse(state);
      if (code !== session.fields.code) throw new CatcherError('code-rejected', '驗證碼不正確');
      return list({ ...session, fields: { id: idNumber, birthday: birthday.replaceAll('-', '') } });
    },

    listCampaigns: (state) => list(JSON.parse(state)),

    async submit(state, campaignIds) {
      const session: BankSession = JSON.parse(state);
      const receipts: Receipt[] = [];
      for (let start = 0; start < campaignIds.length; start += submitLimit) {
        const ids = campaignIds.slice(start, start + submitLimit);
        const slots = Array.from({ length: submitLimit }, (_, index) => [`campaign${index + 1}`, ids[index] ?? '']);
        receipts.push(...(await call<Receipt[]>(session, 'CCN2', { id: session.fields.id, ...Object.fromEntries(slots) })));
      }
      if (receipts.length === campaignIds.length && receipts.every(({ D05 }) => D05 === 'Y')) {
        return { state: JSON.stringify(session), outcome: 'registered' };
      }
      const chosen = (await readOptions(session)).filter(({ P01 }) => campaignIds.includes(P01));
      const isEvery = (test: (option: EntieOption) => boolean) => chosen.length === campaignIds.length && chosen.every(test);
      const outcome = isEvery(isRegistered) ? 'registered' : isEvery(isFull) ? 'full' : 'unconfirmed';
      return { state: JSON.stringify(session), outcome };
    },
  };
}
