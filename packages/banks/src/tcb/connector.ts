import { CatcherError, type BankConnector } from '@catcher/core';
import { request, type BankSession, type Fetch } from '../http/bank-session';
import { idOf, readReply, toCampaigns, type Activity, type Reply } from './replies';

interface TcbSession extends BankSession {
  activities: Activity[];
}

const site = 'https://cobank.tcb-bank.com.tw/TCB.TWNB.IDV.NEW.WEB';
const challengeLifetime = 3 * 60_000;

const restore = (state: string): TcbSession => JSON.parse(state);

export function createTcbConnector(fetch: Fetch): BankConnector {
  const call = async <T>(session: BankSession, action: string, body: string): Promise<Reply<T>> => {
    const reply = await request(fetch, session, `${site}/rest/general/cCardActivityRegSet/${action}`, body, {
      'Content-Type': 'application/json; charset=UTF-8',
      'X-XSRF-TOKEN': session.cookies['XSRF-TOKEN'],
    });
    return readReply(reply.text());
  };

  const list = async (session: TcbSession) => {
    const { result } = await call<Activity[]>(session, 'doBtnQueryRegListAction', session.fields.idNumber);
    const activities = result ?? [];
    return { state: JSON.stringify({ ...session, activities }), campaigns: toCampaigns(activities) };
  };

  return {
    async open() {
      const session: TcbSession = { cookies: {}, fields: {}, activities: [] };
      await request(fetch, session, `${site}/General/cCardActivityRegSet`);
      return { state: JSON.stringify(session), challenge: null };
    },

    verify: (state, { idNumber }) => list({ ...restore(state), fields: { idNumber } }),

    listCampaigns: (state) => list(restore(state)),

    async challenge(state) {
      const session = restore(state);
      const image = await request(fetch, session, `${site}/rest/auth/graphCode?t=${Date.now()}`);
      return {
        state: JSON.stringify(session),
        challenge: { image: image.dataUrl(), length: 4, expiresAt: new Date(Date.now() + challengeLifetime).toISOString() },
      };
    },

    async submit(state, [campaignId], code = '') {
      const session = restore(state);
      const activity = session.activities.find((candidate) => idOf(candidate) === campaignId);
      if (!activity) throw new CatcherError('invalid', '合作金庫沒有開放這個活動');
      const form = { customerId: session.fields.idNumber, creditCardActivity: activity, graphCode: code.toUpperCase() };
      const { outcome, result } = await call(session, 'doBtnConfirmAction', JSON.stringify(form));
      return { state: JSON.stringify(session), outcome: outcome ?? (result ? 'registered' : 'unconfirmed') };
    },
  };
}
