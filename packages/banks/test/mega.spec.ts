import { describe, expect, it } from 'vitest';
import type { Fetch } from '../src/http/bank-session';
import { createMegaConnector } from '../src/mega/connector';
import { findPages, readTables, toCampaign, type Discount, type Row } from '../src/mega/overview';
import { readOutcome } from '../src/mega/registration';

const identity = { idNumber: 'A123456789', birthday: '1990-07-31' };
const now = Date.parse('2027-01-10T00:00:00+08:00');

const discount = (Title: string, Description: string, kinds = ['Entry']): Discount => ({
  Title,
  Description,
  DetailPageLinkHtml: `<a href="/event/${Title}">了解更多</a>`,
  KeyValues: { discount: kinds },
});

const row = (ItemID: string, cells: string[], link?: string, ButtonText = '尚未開放登錄'): Row => ({
  ItemID,
  ActivityDescriptions: cells,
  LinkHref: link ? `https://marketing.megabank.com.tw/campaign_login/${link}` : null,
  ButtonText: link ? '立即登錄' : ButtonText,
});

const table = { id: 't', title: '活動', exclusive: false, rows: [] };

const page = `<div activity-table="t1"><div class="l-contentBlock__title">【momo】</div>
  <tbody activity-results="t1" activity-rowId-list="r1|r2|r3"></tbody></div>`;

function createBank(reply: object = {}) {
  const submissions: object[] = [];
  const rows = { r1: row('r1', ['滿千'], 'open'), r2: row('r2', ['卡片設定'], 'setting'), r3: row('r3', ['滿萬']) };
  const fetch: Fetch = async (url, init) => {
    const { pathname } = new URL(url);
    if (pathname.endsWith('GetDiscount')) return Response.json([discount('網購', '活動期間：依各檔期公告')]);
    if (pathname.endsWith('GetActivityDataRows')) return Response.json({ TableRowData: { t1: rows } });
    if (pathname.startsWith('/event/')) return new Response(page);
    if (pathname.endsWith('/captcha')) return new Response('<svg/>', { headers: { 'Content-Type': 'image/svg+xml' } });
    if (pathname.endsWith('/ticket') && init.method === 'GET') return Response.json({ _id: 'ticket' });
    if (init.method === 'POST') {
      submissions.push({ pathname: pathname.split('/campaign/')[1], ...JSON.parse(String(init.body)) });
      return Response.json(reply);
    }
    return Response.json({ _id: `id-${pathname.split('/').pop()}`, login_mode: pathname.endsWith('open') ? 'C' : 'A' });
  };
  return { fetch, submissions };
}

describe('mega connector', () => {
  it('lists campaigns, leaves out card settings, and registers with its own code', async () => {
    const bank = createBank();
    const connector = createMegaConnector(bank.fetch);
    const opened = await connector.open();
    expect(opened.challenge).toBeNull();
    const { state, campaigns } = await connector.verify(opened.state, identity, '');
    expect(campaigns).toEqual([
      { id: 'r1', name: '網購 【momo】 滿千', registered: false },
      { id: 'r3', name: '網購 【momo】 滿萬', registered: false, upcoming: true },
    ]);
    const asked = await connector.challenge!(state, 'r1');
    expect(asked.challenge?.image).toBe(`data:image/svg+xml;base64,${btoa('<svg/>')}`);
    expect((await connector.submit(asked.state, ['r1'], '1234')).outcome).toBe('registered');
    expect(bank.submissions).toEqual([
      { pathname: 'id-open/ticket/ticket', data1: identity.idNumber, data2: '19900731', captcha: '1234' },
    ]);
    await expect(connector.challenge!(state, 'r3')).rejects.toMatchObject({ code: 'invalid' });
  });

  it('reads what the bank answered', () => {
    expect(readOutcome({})).toBe('registered');
    expect(readOutcome({ err: true, msg: '7005' })).toBe('registered');
    expect(readOutcome({ err: true, msg: 'soldout' })).toBe('full');
    expect(() => readOutcome({ err: true, msg: 'captcha error' })).toThrow('驗證碼不正確');
    expect(() => readOutcome({ err: true, msg: '7012' })).toThrow('正卡');
    expect(() => readOutcome({ err: true, msg: 'unknown' })).toThrow('沒有接受');
  });

  it('skips pages that ended long ago or are not campaigns', () => {
    const discounts = [
      discount('進行中', '活動期間：2027/1/1~3/31'),
      discount('民國年', '活動期間：115/10/1-12/31'),
      discount('早就結束', '活動期間：115/9/1~9/30'),
      discount('服務說明', ''),
      discount('免登錄', '活動期間：2027/1/1~3/31', ['Travel']),
    ];
    expect(findPages(discounts, now).map(({ title }) => title)).toEqual(['進行中', '民國年']);
  });

  it('marks tables where only one option is allowed', () => {
    expect(readTables(page.replace('【momo】', '《每月只能擇一登錄》'), '自由選')).toEqual([
      { id: 't1', title: '自由選', exclusive: true, rows: ['r1', 'r2', 'r3'] },
    ]);
  });

  it.each([
    ['2027/1/28 14:00', '2027-01-28T06:00:00.000Z'],
    ['116/1/11 上午10:00開放', '2027-01-11T02:00:00.000Z'],
    ['116/1/15 下午2:00開放', '2027-01-15T06:00:00.000Z'],
    ['116/1/16(六) 14:00開放登錄', '2027-01-16T06:00:00.000Z'],
    ['116/1/20 上午 11時起', '2027-01-20T03:00:00.000Z'],
  ])('reads the opening time %s', (text, opensAt) => {
    expect(toCampaign(row('1', ['滿額', text]), table, now)).toMatchObject({ opensAt });
  });

  it('drops full and finished rows', () => {
    expect(toCampaign(row('1', ['滿額'], undefined, '登錄已額滿'), table, now)).toBeNull();
    expect(toCampaign(row('1', ['滿額'], undefined, '活動已結束'), table, now)).toBeNull();
  });
});
