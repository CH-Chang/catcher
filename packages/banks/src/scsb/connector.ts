import { toCatcherError, type BankConnector, type Campaign, type CatcherError } from '@catcher/core';
import { request, type BankSession, type Fetch } from '../http/bank-session';
import { encodeData, readData } from './payload';

interface Activity {
  UUID: string;
  ACTIVITYNAME: string;
  STATUS: string;
}

const site = 'https://ebank.scsb.com.tw/ternal/ofwbcv05';
const projects = ['0', '1'];
const registered = '0';
const full = '1';
const headers = { 'Content-Type': 'application/json', Page: '01', 'X-Payload-Encoded': '1' };

const restore = (state: string): BankSession => JSON.parse(state);

export function createScsbConnector(fetch: Fetch): BankConnector {
  const call = async <T>(session: BankSession, path: string, data: object) =>
    readData<T>((await request(fetch, session, `${site}/${path}`, JSON.stringify({ Data: encodeData(data) }), headers)).text());

  const readActivities = async (session: BankSession, project: string) => {
    const { idNumber, birthday } = session.fields;
    const form = { LOGIN_PROJECT: project, CUST_ID: idNumber, BIRTHDAY: birthday };
    const data = await call<{ ACTIVITY_TABLE_LIST?: Activity[] } | null>(session, 'begin', form);
    return data?.ACTIVITY_TABLE_LIST ?? [];
  };

  const list = async (session: BankSession) => {
    const campaigns: Campaign[] = [];
    const errors: CatcherError[] = [];
    for (const project of projects) {
      try {
        for (const { ACTIVITYNAME: name, STATUS } of await readActivities(session, project)) {
          if (STATUS !== full) campaigns.push({ id: `${project}:${name}`, name, registered: STATUS === registered });
        }
      } catch (error) {
        errors.push(toCatcherError(error));
      }
    }
    if (errors.length === projects.length) throw errors[0];
    return { state: JSON.stringify(session), campaigns };
  };

  const register = async (session: BankSession, project: string, names: Set<string>) => {
    const isChosen = ({ ACTIVITYNAME }: Activity) => names.has(ACTIVITYNAME);
    const open = (await readActivities(session, project)).filter(
      (activity) => isChosen(activity) && activity.STATUS !== registered && activity.STATUS !== full,
    );
    if (open.length) await call(session, 'commit', { UUID: open.map(({ UUID }) => UUID), ADDRESS: '' });
    const statuses = (await readActivities(session, project)).filter(isChosen).map(({ STATUS }) => STATUS);
    return statuses.length === names.size ? statuses : [...statuses, ''];
  };

  return {
    async open() {
      const session: BankSession = { cookies: {}, fields: {} };
      await request(fetch, session, `${site}/page`);
      await call(session, 'auth', {});
      return { state: JSON.stringify(session), challenge: null };
    },

    verify: (state, { idNumber, birthday }) =>
      list({ ...restore(state), fields: { idNumber, birthday: birthday.replaceAll('-', '/') } }),

    listCampaigns: (state) => list(restore(state)),

    async submit(state, campaignIds) {
      const session = restore(state);
      const statuses: string[] = [];
      for (const project of projects) {
        const names = new Set(campaignIds.filter((id) => id.startsWith(`${project}:`)).map((id) => id.slice(2)));
        if (names.size) statuses.push(...(await register(session, project, names)));
      }
      const isEvery = (expected: string) => statuses.every((status) => status === expected);
      return { state: JSON.stringify(session), outcome: isEvery(registered) ? 'registered' : isEvery(full) ? 'full' : 'unconfirmed' };
    },
  };
}
