import { CatcherError, type BankConnector, type Outcome } from '@catcher/core';
import { request, type BankSession, type Fetch } from '../http/bank-session';
import { readCampaigns, readOutcome, readReply } from './replies';

const site = 'https://www.bankchb.com/frontend';
const challengeLifetime = 3 * 60_000;

const restore = (state: string): BankSession => JSON.parse(state);

export function createChbConnector(fetch: Fetch): BankConnector {
  const call = async (session: BankSession, step: string, fields: Record<string, string> = {}) =>
    readReply(
      (
        await request(fetch, session, `${site}/jsp/getCampaignLog.jsp`, {
          step,
          txtUID: session.fields.idNumber,
          ...fields,
        })
      ).text(),
    );

  const isVerified = async (session: BankSession) =>
    (await call(session, 'checkVerifyStatus', { validCode: session.fields.code })).check === 'Y';

  const list = async (session: BankSession) => {
    const reply = await call(session, 'list');
    if (reply.check === 'N' && !(await isVerified(session))) {
      throw new CatcherError('session-expired', '與銀行的連線已過期');
    }
    return { state: JSON.stringify(session), campaigns: readCampaigns(reply) };
  };

  return {
    async open() {
      const session: BankSession = { cookies: {}, fields: {} };
      await request(fetch, session, `${site}/CampaignLog.html`);
      const image = await request(fetch, session, `${site}/auth?action=createValidNumber&validType=simple&v=${Date.now()}`);
      return {
        state: JSON.stringify(session),
        challenge: {
          image: image.dataUrl(),
          length: 6,
          expiresAt: new Date(Date.now() + challengeLifetime).toISOString(),
        },
      };
    },

    async verify(state, { idNumber }, code) {
      const session = { ...restore(state), fields: { idNumber, code } };
      if (!(await isVerified(session)) && (await call(session, 'verify', { validCode: code })).check !== 'Y') {
        throw new CatcherError('code-rejected', '驗證碼或身分證字號不正確');
      }
      return list(session);
    },

    listCampaigns: (state) => list(restore(state)),

    async submit(state, campaignIds) {
      const session = restore(state);
      const outcomes = new Set<Outcome>();
      for (const id of campaignIds) {
        const [CAMPAIGNID, AWARDID] = id.split(':');
        outcomes.add(readOutcome(await call(session, 'apply', { AWARDID, CAMPAIGNID })));
      }
      const [outcome] = outcomes;
      return { state: JSON.stringify(session), outcome: outcomes.size === 1 ? outcome : 'unconfirmed' };
    },
  };
}
