import { describe, expect, it } from 'vitest';
import type { Fetch } from '../src/http/bank-session';
import { createKgiConnector } from '../src/kgi/connector';
import { readCampaigns, readRegistered } from '../src/kgi/pages';

const identity = { idNumber: 'A123456789', birthday: '1990-07-31' };
const now = Date.parse('2027-01-01T12:00:00+08:00');

const loginPage = `<form id="form"><img src="data:image/jpeg;base64,AQ&#x2B;D" id="CaptchaImg">
  <input id="Captcha" name="Captcha" type="hidden" value="abc"><input name="__RequestVerificationToken" value="token"></form>`;

const rejectedPage = (field: string, message: string) =>
  `${loginPage}<span class="field-validation-error" data-valmsg-for="${field}">*${message}！</span>`;

const row = (id: string, name: string, period: string, attributes = '') => `<div class="accordion__item accordion__item--campaign">
  <input type="checkbox" value="${id}" ${attributes}><label><div class="campaign-title">${name}</div>
  <div>剩餘名額: 30</div><div>登錄時間: ${period}</div></label></div>`;

const listPage = `<input type="hidden" id="fldSysid" value="">
  ${row('AAA001', '1月魔BUY卡行動支付', '1/1 00:00 — 1/31 23:59')}
  ${row('AAA002', '1月momo購物節', '1/21 16:00 — 1/31 23:59', 'disabled')}
  ${row('AAA003', '12月活動', '12/1 00:00 — 12/31 23:59', 'disabled')}`;

const page = (body: string, init?: ResponseInit) => new Response(body, init);

function createBank(reply = '<p>登錄成功</p>', registeredPage = '') {
  const submitted: string[][] = [];
  const fetch: Fetch = async (url, init) => {
    const form = new URLSearchParams(init.body as URLSearchParams);
    const isSignedIn = new Headers(init.headers).get('Cookie')?.includes('signed=1');
    if (url.endsWith('/registrationlist') && init.method === 'GET') return page(loginPage);
    if (url.endsWith('/registrationlist')) {
      const accepted =
        form.get('CaptchaCode') === '123456' &&
        form.get('Captcha') === 'abc' &&
        form.get('__RequestVerificationToken') === 'token' &&
        form.get('Identity') === identity.idNumber &&
        form.get('Birthday') === '19900731';
      return accepted
        ? page('', { status: 302, headers: { Location: '/creditcard/campaign/registrationdetail/', 'Set-Cookie': 'signed=1' } })
        : page(form.get('CaptchaCode') === '123456' ? rejectedPage('Identity', '查無資料') : rejectedPage('CaptchaCode', '驗證碼不正確'));
    }
    if (url.endsWith('/registrationdetail/')) return page(isSignedIn ? listPage : loginPage);
    if (url.includes('/filter/?')) return page(registeredPage);
    submitted.push([...form.getAll('campaignIds[]'), form.get('sysId')!]);
    return isSignedIn ? page(reply) : page('', { status: 401 });
  };
  return { fetch, submitted };
}

async function signIn(bank: ReturnType<typeof createBank>) {
  const connector = createKgiConnector(bank.fetch);
  const { state, challenge } = await connector.open();
  return { connector, challenge, ...(await connector.verify(state, identity, '123456')) };
}

describe('kgi connector', () => {
  it('signs in with the code shown on the page and submits the chosen campaigns', async () => {
    const bank = createBank();
    const { connector, challenge, state, campaigns } = await signIn(bank);
    expect(challenge?.image).toBe('data:image/jpeg;base64,AQ+D');
    expect(campaigns[0]).toEqual({ id: 'AAA001', name: '1月魔BUY卡行動支付', registered: false });
    expect((await connector.submit(state, ['AAA001'])).outcome).toBe('registered');
    expect(bank.submitted).toEqual([['AAA001', 'F02']]);
  });

  it('reads when a campaign opens and leaves out the closed ones', () => {
    expect(readCampaigns(listPage, now)).toEqual([
      { id: 'AAA001', name: '1月魔BUY卡行動支付', registered: false },
      { id: 'AAA002', name: '1月momo購物節', registered: false, opensAt: '2027-01-21T08:00:00.000Z' },
    ]);
    const nextYear = readCampaigns(row('B', '新年', '1/5 10:00 — 1/31 23:59', 'disabled'), Date.parse('2027-12-30T12:00:00+08:00'));
    expect(nextYear[0].opensAt).toBe('2028-01-05T02:00:00.000Z');
  });

  it('marks the registered campaigns and forgets the ones that are over', async () => {
    const registered = row('', '1月魔BUY卡行動支付', '').replace(/<input[^>]*>/, '');
    const bank = createBank(undefined, registered);
    const { campaigns } = await signIn(bank);
    expect(campaigns.filter(({ name }) => name.includes('魔BUY'))).toEqual([
      { id: '1月魔BUY卡行動支付', name: '1月魔BUY卡行動支付', registered: true },
    ]);
    const page = row('A', '1月', '1/1 00:00 — 1/31 23:59') + row('B', '第1季', '1/1 00:00 — 3/31 23:59');
    expect(readRegistered(page, Date.parse('2027-02-01T00:00:00+08:00'))).toEqual([{ id: 'B', name: '第1季', registered: true }]);
  });

  it.each([
    ['<p>登錄失敗，名額已額滿</p>', 'full'],
    ['<p>您已登錄失敗</p>', 'unconfirmed'],
    ['<p>請稍後再試</p>', 'unconfirmed'],
  ])('does not claim success for %s', async (reply, outcome) => {
    const { connector, state } = await signIn(createBank(reply));
    expect((await connector.submit(state, ['AAA001'])).outcome).toBe(outcome);
  });

  it('rejects a wrong code and notices an expired session', async () => {
    const connector = createKgiConnector(createBank().fetch);
    const { state } = await connector.open();
    await expect(connector.verify(state, identity, '000000')).rejects.toMatchObject({ code: 'code-rejected', message: '驗證碼不正確' });
    await expect(connector.verify(state, { ...identity, birthday: '1990-08-01' }, '123456')).rejects.toMatchObject({
      code: 'invalid',
      message: '查無資料',
    });
    await expect(connector.listCampaigns(state)).rejects.toMatchObject({ code: 'session-expired' });
    await expect(connector.submit(state, ['AAA001'])).rejects.toMatchObject({ code: 'session-expired' });
  });
});
