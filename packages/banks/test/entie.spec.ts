import { describe, expect, it } from 'vitest';
import { createEntieConnector, toCampaigns, type EntieOption } from '../src/entie/connector';
import type { Fetch } from '../src/http/bank-session';

const identity = { idNumber: 'A123456789', birthday: '1990-07-31' };
const option = (P01: string, P09: string, P04: string, rest: Partial<EntieOption> = {}): EntieOption => ({
  P01,
  P02: '1150101',
  P03: '1991231',
  P04,
  P09,
  P11: 'N',
  ...rest,
});
const encode = (value: unknown) => btoa(encodeURI(JSON.stringify(value)));

function createBank({ accepts = true } = {}) {
  const options = [option('1', '保費', '回饋'), option('2', '保費', '分期'), option('3', '旅遊', '抽獎')];
  const submissions: Record<string, string>[] = [];
  const fetch: Fetch = async (url, init) => {
    const path = new URL(url).pathname.split('/').pop();
    if (path === 'CCN101') return Response.json({ status: 'S101', data: encode(options) });
    const form = JSON.parse(decodeURI(atob(new URLSearchParams(String(init.body)).get('data')!)));
    if (path === 'CCN100') {
      const isKnown = form.id === identity.idNumber && form.birthday === '19900731';
      return isKnown
        ? Response.json({ status: 'S101', data: encode(options) })
        : Response.json({ status: 'E001', msg: '資料不符' }, { status: 400 });
    }
    submissions.push(form);
    const ids = Object.entries<string>(form).flatMap(([key, value]) => (key.startsWith('campaign') && value ? [value] : []));
    if (accepts) for (const item of options) if (ids.includes(item.P01)) item.P06 = 'Y';
    return Response.json({ status: 'S101', data: encode(ids.map(() => ({ D05: accepts ? 'Y' : 'N' }))) });
  };
  return { fetch, submissions };
}

async function signIn(fetch: Fetch) {
  const connector = createEntieConnector(fetch);
  const { state } = await connector.open();
  return { connector, ...(await connector.verify(state, identity, JSON.parse(state).fields.code)) };
}

describe('entie connector', () => {
  it('registers the picked options and reads them back', async () => {
    const bank = createBank();
    const { connector, state, campaigns } = await signIn(bank.fetch);
    expect(campaigns).toMatchObject([
      { id: '1', name: '保費 回饋', exclusiveGroup: '保費' },
      { id: '2', name: '保費 分期', exclusiveGroup: '保費' },
      { id: '3', name: '旅遊 抽獎' },
    ]);
    expect((await connector.submit(state, ['1', '3'])).outcome).toBe('registered');
    expect(bank.submissions).toMatchObject([{ id: identity.idNumber, campaign1: '1', campaign2: '3', campaign16: '' }]);
    expect((await connector.listCampaigns(state)).campaigns.map(({ registered }) => registered)).toEqual([true, false, true]);
  });

  it('does not claim success when the bank refuses', async () => {
    const { connector, state } = await signIn(createBank({ accepts: false }).fetch);
    expect((await connector.submit(state, ['1'])).outcome).toBe('unconfirmed');
  });

  it('insists on the code and passes on what the bank says', async () => {
    const connector = createEntieConnector(createBank().fetch);
    const { state } = await connector.open();
    await expect(connector.verify(state, identity, '')).rejects.toMatchObject({ code: 'code-rejected' });
    await expect(
      connector.verify(state, { ...identity, birthday: '1990-08-01' }, JSON.parse(state).fields.code),
    ).rejects.toMatchObject({ code: 'invalid', message: '資料不符' });
  });

  it('hides full or finished options and dates the upcoming ones', () => {
    const options = [
      option('1', 'A', '額滿', { P11: 'Y' }),
      option('2', 'B', '結束', { P03: '1151231' }),
      option('3', 'C', '下月', { P02: '1160201' }),
    ];
    expect(toCampaigns(options, Date.parse('2027-01-10T00:00:00+08:00'))).toEqual([
      { id: '3', name: 'C 下月', registered: false, opensAt: '2027-01-31T16:00:00.000Z' },
    ]);
  });
});
