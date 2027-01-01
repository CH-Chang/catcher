import { describe, expect, it } from 'vitest';
import { createEsunConnector } from '../src/esun/connector';
import { readCampaigns } from '../src/esun/pages';
import type { Fetch } from '../src/http/bank-session';

const identity = { idNumber: 'A123456789', birthday: '1990-07-31' };
const loginPage = '<form id="identifyForm"></form>';

const row = (name: string, button: string, period = '2027/01/01 ~ 2027/01/31') => `<tr><td><div class="activityName">${name}</div>
  <div class="activityInfo"><span>登錄期間:</span> ${period}</div></td><td><div>${button}</div></td></tr>`;
const openButton = (id: string) => `<a class="fitBtn btns" onclick="activityLogin(this, '活動')" value="${id}">登錄</a>`;
const closedButton = '<a class="fitBtn btns greyBtn" onclick="canNotLogin()">登錄</a>';

const listPage = `<button id="activitySectionBtn"></button><table>
  ${row('碳帳戶', openButton('AB1'))}${row('保費分期', openButton('AB2'))}
  ${row('購物節', closedButton, '2027/01/22 ~ 2027/01/31')}
  ${row('<span>【已額滿】</span>分期', '')}</table>`;

function createBank(codes: Record<string, string> = {}) {
  const submitted: string[] = [];
  const fetch: Fetch = async (url, init) => {
    const form = new URLSearchParams(init.body as URLSearchParams);
    const isSignedIn = new Headers(init.headers).get('Cookie')?.includes('signed=1');
    if (url.includes('genCaptcha')) return new Response(new Uint8Array([1, 2, 3]), { headers: { 'Content-Type': 'image/jpeg;charset=UTF-8' } });
    if (url.includes('identify?')) return new Response(loginPage);
    if (url.endsWith('/identify')) {
      const accepted = form.get('nCaptcha') === '12345' && form.get('CHID') === identity.idNumber && form.get('DTBR') === '19900731';
      return accepted ? new Response(listPage, { headers: { 'Set-Cookie': 'signed=1' } }) : new Response(loginPage);
    }
    if (url.endsWith('/qryIntegrate')) return new Response(isSignedIn ? listPage : loginPage);
    const id = form.get('loginId')!;
    submitted.push(id);
    return Response.json({ RC: codes[id] ?? 'OK' });
  };
  return { fetch, submitted };
}

async function signIn(bank: ReturnType<typeof createBank>) {
  const connector = createEsunConnector(bank.fetch);
  const { state } = await connector.open();
  return { connector, ...(await connector.verify(state, identity, '12345')) };
}

describe('esun connector', () => {
  it('registers every chosen campaign', async () => {
    const bank = createBank();
    const { connector, state } = await signIn(bank);
    expect((await connector.submit(state, ['AB1', 'AB2'])).outcome).toBe('registered');
    expect(bank.submitted).toEqual(['AB1', 'AB2']);
  });

  it('lists open and upcoming campaigns without the full ones', () => {
    expect(readCampaigns(listPage, Date.parse('2027-01-01T12:00:00+08:00'))).toEqual([
      { id: 'AB1', name: '碳帳戶', registered: false },
      { id: 'AB2', name: '保費分期', registered: false },
      { id: '購物節', name: '購物節', registered: false, opensAt: '2027-01-21T16:00:00.000Z' },
    ]);
  });

  it('does not claim success when one campaign was refused', async () => {
    const { connector, state } = await signIn(createBank({ AB2: 'ER' }));
    expect((await connector.submit(state, ['AB1', 'AB2'])).outcome).toBe('unconfirmed');
  });

  it('rejects a wrong code and notices an expired session', async () => {
    const connector = createEsunConnector(createBank().fetch);
    const { state } = await connector.open();
    await expect(connector.verify(state, identity, '00000')).rejects.toMatchObject({ code: 'code-rejected' });
    await expect(connector.listCampaigns(state)).rejects.toMatchObject({ code: 'session-expired' });
  });
});
