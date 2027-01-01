import { CatcherError, type BankConnector, type Campaign } from '@catcher/core';
import { request, type BankSession, type Fetch } from '../http/bank-session';
import { findPages, isOpenRow, readTables, toCampaign, type Discount, type Row, type Table } from './overview';
import { readOutcome, type Reply } from './registration';

interface MegaSession extends BankSession {
  tables: Table[];
  publications: Record<string, string>;
}

interface Publication {
  _id: string;
  login_mode: string;
}

interface Ticket extends Reply {
  _id: string;
}

const site = 'https://www.megabank.com.tw';
const registrationApi = 'https://marketing.megabank.com.tw/campaign_login/api/campaign_login_publish/v1/campaign';
const query = '?sc_lang=zh-TW&sc_site=bank-zh-tw&dic_lang=zh-TW';
const overview = { itemID: '{F9A985A0-EA67-4BF8-A865-9E1522CBC298}', settingID: '{2C3011E0-9805-415A-87BA-9E4B02EE09BA}' };
const birthdayMode = 'C';
const concurrency = 5;
const challengeLifetime = 3 * 60_000;

const openingOrder = ({ opensAt, upcoming }: Campaign) => (upcoming ? Number.MAX_VALUE : opensAt ? Date.parse(opensAt) : 0);

const restore = (state: string): MegaSession => JSON.parse(state);

function readJson<T>(text: string): T {
  try {
    return JSON.parse(text);
  } catch {
    throw new CatcherError('page-changed', '兆豐銀行的登錄頁面已經變更');
  }
}

async function mapConcurrently<T, R>(items: T[], task: (item: T) => Promise<R>) {
  const results: R[] = [];
  const queue = items.entries();
  const work = async () => {
    for (const [index, item] of queue) results[index] = await task(item);
  };
  await Promise.all(Array.from({ length: concurrency }, work));
  return results;
}

export function createMegaConnector(fetch: Fetch): BankConnector {
  const call = async <T>(session: BankSession, url: string, form?: Record<string, string> | URLSearchParams | string, type?: string) =>
    readJson<T>((await request(fetch, session, url, form, type ? { 'Content-Type': type } : undefined)).text());

  const readRows = async (session: MegaSession) => {
    const form = new URLSearchParams();
    session.tables.forEach(({ id, rows }, index) => {
      form.append(`Tables[${index}][TableID]`, id);
      for (const row of rows) form.append(`Tables[${index}][ActivityIDs][]`, row);
    });
    const url = `${site}/api/client/ActivityRegisterTable/GetActivityDataRows${query}`;
    const { TableRowData } = await call<{ TableRowData: Record<string, Record<string, Row>> }>(session, url, form);
    return session.tables.flatMap((table) => Object.values(TableRowData[table.id] ?? {}).map((row) => ({ row, table })));
  };

  const list = async (session: MegaSession) => {
    const rows = await readRows(session);
    const publications: Record<string, string> = {};
    await mapConcurrently(
      rows.filter(({ row }) => isOpenRow(row)),
      async ({ row }) => {
        const name = new URL(row.LinkHref!, site).pathname.split('/').pop();
        const publication = await call<Publication>(session, `${registrationApi}/${name}`);
        if (publication.login_mode === birthdayMode) publications[row.ItemID] = publication._id;
      },
    );
    const campaigns = rows
      .filter(({ row }) => !isOpenRow(row) || publications[row.ItemID])
      .map(({ row, table }) => toCampaign(row, table))
      .filter((campaign): campaign is Campaign => campaign !== null)
      .filter(({ name, upcoming }, index, all) => !upcoming || all.findIndex((other) => other.name === name) === index)
      .sort((a, b) => openingOrder(a) - openingOrder(b));
    return { state: JSON.stringify({ ...session, publications }), campaigns };
  };

  return {
    async open() {
      const session: MegaSession = { cookies: {}, fields: {}, tables: [], publications: {} };
      const discounts = await call<Discount[]>(session, `${site}/api/client/DiscountOverview/GetDiscount${query}`, overview);
      const tables = await mapConcurrently(findPages(discounts), async ({ title, path }) =>
        readTables((await request(fetch, session, site + path)).text(), title),
      );
      return { state: JSON.stringify({ ...session, tables: tables.flat() }), challenge: null };
    },

    verify: (state, { idNumber, birthday }) =>
      list({ ...restore(state), fields: { idNumber, birthday: birthday.replaceAll('-', '') } }),

    listCampaigns: (state) => list(restore(state)),

    async challenge(state, campaignId) {
      const session = restore(state);
      const publication = session.publications[campaignId];
      if (!publication) throw new CatcherError('invalid', '活動還沒開放登錄');
      const ticket = await call<Ticket>(session, `${registrationApi}/${publication}/ticket`);
      if (ticket.err) return { state, challenge: readOutcome(ticket) && null };
      const path = `${registrationApi}/${publication}/ticket/${ticket._id}`;
      const image = await request(fetch, session, `${path}/captcha?time=${Date.now()}`);
      return {
        state: JSON.stringify({ ...session, fields: { ...session.fields, path } }),
        challenge: { image: image.dataUrl(), length: 4, expiresAt: new Date(Date.now() + challengeLifetime).toISOString() },
      };
    },

    async submit(state, _campaignIds, code = '') {
      const session = restore(state);
      const { idNumber, birthday, path } = session.fields;
      const form = JSON.stringify({ data1: idNumber, data2: birthday, captcha: code });
      return { state: JSON.stringify(session), outcome: readOutcome(await call<Reply>(session, path, form, 'application/json')) };
    },
  };
}
