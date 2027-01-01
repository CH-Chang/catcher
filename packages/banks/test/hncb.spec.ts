import { describe, expect, it } from 'vitest';
import { createHncbConnector } from '../src/hncb/connector';
import { readOffers } from '../src/hncb/offers';
import type { Fetch } from '../src/http/bank-session';

const identity = { idNumber: 'A123456789', birthday: '1990-07-31' };
const now = Date.parse('2027-01-10T00:00:00+08:00');
const name = '\xac\xa1\xb0\xca';
const button = (id: string, limited = 'N', otp = 'N') =>
  `<a onclick="assignPROMOTE('${id}','p','p','${name}+1','${limited}','${otp}');">\xa5\xdf\xa7Y\xb5n\xbf\xfd</a>`;
const closed = `<a onclick="alert('\xa5\xbc\xb6}\xa9\xf1\xb5n\xbf\xfd');">\xa5\xbc\xb6}\xa9\xf1\xb5n\xbf\xfd</a>`;

const item = (action: string, { left = '817', start = '2027-01-01' } = {}) => `<div class="item showrole">
  <span>\xb3\xd1\xbel\xa6W\xc3B
  ${left}
  </span>
  <div class="date">\xb5n\xbf\xfd\xb4\xc1\xb6\xa1\xa1G${start} \xa6\xdc 2027-01-31</div>
  <div class="title2"><span>${name}+1</span></div>${action}</div>`;

const dataUrl = (page: string) => `data:text/html;base64,${btoa(page)}`;

function createBank(pages: string[], { accepts = true, allowed = 'Y' } = {}) {
  const submissions: string[] = [];
  let page = '';
  const fetch: Fetch = async (url, init) => {
    const { pathname } = new URL(url);
    if (pathname.endsWith('CaptchaImage_2.jsp')) return new Response('png', { headers: { 'Content-Type': 'image/png' } });
    if (pathname.endsWith('chkRegisted.jsp')) return new Response(accepts && submissions.length ? '0' : '1');
    if (pathname.endsWith('limiteAllow.jsp')) return new Response(allowed);
    if (init.method === 'POST') {
      submissions.push(String(init.body));
      return new Response('');
    }
    page = pages.shift() ?? page;
    return new Response(Uint8Array.from(page, (char) => char.charCodeAt(0)));
  };
  return { connector: createHncbConnector(fetch), submissions };
}

async function askCode({ connector }: ReturnType<typeof createBank>) {
  const opened = await connector.open();
  const { state, campaigns } = await connector.verify(opened.state, identity, '');
  return { campaigns, asked: await connector.challenge!(state, 'open') };
}

describe('hncb connector', () => {
  it('registers one campaign with the bytes the page gave', async () => {
    const bank = createBank([item(button('open'))]);
    const { campaigns, asked } = await askCode(bank);
    expect(campaigns).toEqual([{ id: 'open', name: '活動+1', registered: false }]);
    expect(asked.challenge).toMatchObject({ image: `data:image/png;base64,${btoa('png')}`, length: 4 });
    expect((await bank.connector.submit(asked.state, ['open'], '1234')).outcome).toBe('registered');
    expect(bank.submissions).toEqual([
      'trx=com.lb.wibc.trx.CardPromoteOverall_RWD&state=register&chk=Y&PROMOTE_ID=open&ISCUSTOM=N&NEED_OTP=N' +
        '&IDNO=A123456789&TrxCaptchaKey=1234&SHOW_TEXT=%ac%a1%b0%ca%2b1',
    ]);
    expect((await bank.connector.listCampaigns(asked.state)).campaigns[0].registered).toBe(true);
  });

  it('asks again when nothing was recorded, and reports a campaign that filled up', async () => {
    const refused = createBank([item(button('open'))], { accepts: false });
    const first = await askCode(refused);
    await expect(refused.connector.submit(first.asked.state, ['open'], '1234')).rejects.toMatchObject({ code: 'code-rejected' });
    const filled = createBank([item(button('open')), item(button('open'), { left: '0' })], { accepts: false });
    const second = await askCode(filled);
    expect((await filled.connector.submit(second.asked.state, ['open'], '1234')).outcome).toBe('full');
  });

  it('refuses a campaign limited to other customers', async () => {
    await expect(askCode(createBank([item(button('open', 'Y'))], { allowed: 'N' }))).rejects.toMatchObject({ code: 'invalid' });
  });

  it('reads opening times and leaves out campaigns that need a one-time password', () => {
    const page = item(closed, { start: '2027-01-28' }) + item(closed) + item(button('otp', 'N', 'Y'));
    expect(readOffers(dataUrl(page), now).map(({ campaign }) => campaign)).toEqual([
      { id: '活動+1', name: '活動+1', registered: false, opensAt: '2027-01-27T16:00:00.000Z' },
      { id: '活動+1', name: '活動+1', registered: false, upcoming: true },
    ]);
    expect(readOffers(dataUrl(item(button('full'), { left: '0' })), now)[0].isFull).toBe(true);
  });
});
