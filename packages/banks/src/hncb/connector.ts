import { CatcherError, type BankConnector } from '@catcher/core';
import { request, type BankSession, type Fetch } from '../http/bank-session';
import { readOffers, type Offer } from './offers';

interface HncbSession extends BankSession {
  offers: Offer[];
}

const site = 'https://netbank.hncb.com.tw/netbank';
const dispatcher = `${site}/servlet/TrxDispatcher`;
const trx = 'com.lb.wibc.trx.CardPromoteOverall_RWD';
const challengeLifetime = 3 * 60_000;
const registeredReply = '0';
const unregisteredReply = '1';

const restore = (state: string): HncbSession => JSON.parse(state);

export function createHncbConnector(fetch: Fetch): BankConnector {
  const loadOffers = async (session: BankSession) =>
    readOffers((await request(fetch, session, `${dispatcher}?trx=${trx}&state=prompt`)).dataUrl());

  const check = async (session: BankSession, page: string, promotionId: string) => {
    const query = new URLSearchParams({ pID: session.fields.idNumber, PROMOTE_ID: promotionId });
    return (await request(fetch, session, `${site}/pages/jsp/CardPromoteOverall_RWD/html/${page}.jsp?${query}`)).text().trim();
  };

  const isRegistered = async (session: BankSession, promotionId: string) => {
    const reply = await check(session, 'crdOverall_chkRegisted', promotionId);
    if (reply !== registeredReply && reply !== unregisteredReply) {
      throw new CatcherError('page-changed', '華南銀行的登錄頁面已經變更');
    }
    return reply === registeredReply;
  };

  const list = async (session: HncbSession) => {
    const loaded = await loadOffers(session);
    const offers = await Promise.all(
      loaded.map(async (offer) => {
        const registered = offer.promotion ? await isRegistered(session, offer.promotion.id) : false;
        return { ...offer, campaign: { ...offer.campaign, registered } };
      }),
    );
    return {
      state: JSON.stringify({ ...session, offers }),
      campaigns: offers.filter(({ campaign, isFull }) => campaign.registered || !isFull).map(({ campaign }) => campaign),
    };
  };

  const promotionOf = ({ offers }: HncbSession, campaignId: string) => {
    const promotion = offers.find(({ campaign }) => campaign.id === campaignId)?.promotion;
    if (!promotion) throw new CatcherError('invalid', '活動還沒開放登錄');
    return promotion;
  };

  return {
    open: async () => ({ state: JSON.stringify({ cookies: {}, fields: {}, offers: [] }), challenge: null }),

    verify: (state, { idNumber }) => list({ ...restore(state), fields: { idNumber } }),

    listCampaigns: (state) => list(restore(state)),

    async challenge(state, campaignId) {
      const session = restore(state);
      const { id, isLimited } = promotionOf(session, campaignId);
      if (isLimited === 'Y' && (await check(session, 'crdOverall_limiteAllow', id)) !== 'Y') {
        throw new CatcherError('invalid', '這個活動限華南銀行指定的客戶登錄');
      }
      const image = await request(fetch, session, `${site}/pages/jsp/html/CaptchaImage_2.jsp?reload=${Date.now()}`);
      return {
        state: JSON.stringify(session),
        challenge: { image: image.dataUrl(), length: 4, expiresAt: new Date(Date.now() + challengeLifetime).toISOString() },
      };
    },

    async submit(state, [campaignId], code = '') {
      const session = restore(state);
      const { id, encodedName, isLimited } = promotionOf(session, campaignId);
      const form = new URLSearchParams({
        trx,
        state: 'register',
        chk: 'Y',
        PROMOTE_ID: id,
        ISCUSTOM: isLimited,
        NEED_OTP: 'N',
        IDNO: session.fields.idNumber,
        TrxCaptchaKey: code,
      });
      await request(fetch, session, dispatcher, `${form}&SHOW_TEXT=${encodedName}`, {
        'Content-Type': 'application/x-www-form-urlencoded',
      });
      if (await isRegistered(session, id)) return { state: JSON.stringify(session), outcome: 'registered' };
      const offer = (await loadOffers(session)).find(({ promotion }) => promotion?.id === id);
      if (!offer || offer.isFull) return { state: JSON.stringify(session), outcome: 'full' };
      throw new CatcherError('code-rejected', '華南銀行沒有收到登錄，請確認驗證碼，且登錄人是正卡持卡人');
    },
  };
}
