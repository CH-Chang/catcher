import type { Identity } from '@catcher/core';
import { describe, expect, it } from 'vitest';
import { createChbConnector } from '../src/chb/connector';
import type { Fetch } from '../src/http/bank-session';

const identity: Identity = { idNumber: 'A123456789', birthday: '1990-07-31' };
const row = (CAMPAIGNID: string, AWARDID: string, CAMPAIGNNAME: string, AWARDITEM: string, checkbox = 'Y', SINGLE = 'N') => ({
  CAMPAIGNID,
  AWARDID,
  CAMPAIGNNAME,
  AWARDITEM,
  checkbox,
  SINGLE,
});

function createBank(applyReply: Record<string, object> = {}) {
  const applied: string[] = [];
  let verified = false;
  const reply = (form: URLSearchParams) => {
    const award = form.get('AWARDID')!;
    switch (form.get('step')) {
      case 'checkVerifyStatus':
        return { check: verified ? 'Y' : 'F' };
      case 'verify':
        verified = form.get('validCode') === '123456' && form.get('txtUID') === identity.idNumber;
        return { check: verified ? 'Y' : 'N', msg: '驗證碼錯誤' };
      case 'list':
        return verified
          ? {
              check: 'Y',
              data: [
                row('10', '1', 'My樂行動支付', '3%回饋'),
                row('20', '2', '3C分期', '3期', 'Y', 'Y'),
                row('20', '3', '3C分期', '6期', 'Y', 'Y'),
                row('30', '4', '保費回饋', '1.1%', '已登錄'),
                row('40', '5', '餐飲', '折扣', '已額滿'),
              ],
            }
          : { check: 'N' };
      default:
        applied.push(award);
        return applyReply[award] ?? { check: 'Y' };
    }
  };
  const fetch: Fetch = async (url, init) => {
    if (url.endsWith('CampaignLog.html')) return new Response('', { headers: { 'Set-Cookie': 'JSESSIONID=s1; Path=/frontend' } });
    if (!new Headers(init.headers).get('Cookie')?.includes('JSESSIONID=s1')) return new Response(null, { status: 403 });
    if (url.includes('/auth?')) return new Response(new Uint8Array([1, 2, 3]), { headers: { 'Content-Type': 'image/jpeg' } });
    return Response.json(reply(new URLSearchParams(init.body as URLSearchParams)));
  };
  return { fetch, applied, expire: () => (verified = false) };
}

async function signIn(bank: ReturnType<typeof createBank>) {
  const connector = createChbConnector(bank.fetch);
  const { state } = await connector.open();
  return { connector, ...(await connector.verify(state, identity, '123456')) };
}

describe('chb connector', () => {
  it('lists the campaigns that can be registered and marks exclusive ones', async () => {
    const { campaigns } = await signIn(createBank());
    expect(campaigns).toEqual([
      { id: '10:1', name: 'My樂行動支付-3%回饋', registered: false },
      { id: '20:2', name: '3C分期-3期', registered: false, exclusiveGroup: '20' },
      { id: '20:3', name: '3C分期-6期', registered: false, exclusiveGroup: '20' },
      { id: '30:4', name: '保費回饋-1.1%', registered: true },
    ]);
  });

  it('applies every chosen campaign', async () => {
    const bank = createBank();
    const { connector, state } = await signIn(bank);
    expect((await connector.submit(state, ['10:1', '20:3'])).outcome).toBe('registered');
    expect(bank.applied).toEqual(['1', '3']);
  });

  it.each([
    [{ 1: { check: 'N', msg: '名額已額滿' } }, ['10:1'], 'full'],
    [{ 1: { check: 'N', msg: '您已登錄過此活動' } }, ['10:1'], 'registered'],
    [{ 1: { check: 'N', msg: '系統錯誤' } }, ['10:1'], 'unconfirmed'],
    [{ 1: { check: 'N', msg: '名額已額滿' } }, ['10:1', '20:3'], 'unconfirmed'],
  ])('reads the reply %j', async (replies, ids, outcome) => {
    const { connector, state } = await signIn(createBank(replies));
    expect((await connector.submit(state, ids)).outcome).toBe(outcome);
  });

  it('rejects a wrong code and notices an expired session', async () => {
    const bank = createBank();
    const { connector, state } = await signIn(bank);
    bank.expire();
    await expect(connector.listCampaigns(state)).rejects.toMatchObject({ code: 'session-expired' });
    await expect(connector.verify(state, identity, '000000')).rejects.toMatchObject({ code: 'code-rejected' });
  });
});
