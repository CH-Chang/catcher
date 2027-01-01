import type { Identity } from '@catcher/core';
import { beforeAll, describe, expect, it } from 'vitest';
import { createFeibConnector } from '../src/feib/connector';
import type { Fetch } from '../src/http/bank-session';

const identity: Identity = { idNumber: 'A123456789', birthday: '1990-07-31' };
const algorithm = { name: 'RSA-OAEP', hash: 'SHA-256' };

let keys: CryptoKeyPair;
let publicKey: string;

beforeAll(async () => {
  keys = await crypto.subtle.generateKey(
    { ...algorithm, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) },
    true,
    ['encrypt', 'decrypt'],
  );
  publicKey = Buffer.from(await crypto.subtle.exportKey('spki', keys.publicKey)).toString('base64');
});

const loginPage = () => `<script>
  addHiddenField($('#chkForm'), 'keyId', 'key-1');
  addHiddenField($('#chkForm'), 'pubKey', '${publicKey}');
  addHiddenField($('#chkForm'), 'encMode', '2');
  var checkLogin = '';
</script>`;

const campaignPage = `<script>var checkLogin = 'A12****789';</script><table>
  <tr class="sort"><td><input type="checkbox" name="event_ids" value="71"></td><td>百貨分期</td><td>滿萬送百</td></tr>
  <tr class="sort"><td><input type="checkbox" name="event_ids" value="72" checked disabled></td><td>保費分期</td></tr>
</table>`;

const page = (body: string, headers: Record<string, string> = {}) =>
  new Response(body, { headers: { 'Content-Type': 'text/html', ...headers } });

function createBank() {
  const submitted: string[][] = [];
  const fetch: Fetch = async (url, init) => {
    const cookie = new Headers(init.headers).get('Cookie') ?? '';
    const form = new URLSearchParams(init.body as URLSearchParams);
    const path = new URL(url).pathname.split('/').at(-1);
    if (path === 'index.do') {
      return cookie.includes('signed=1') ? page(campaignPage) : page(loginPage(), { 'Set-Cookie': 'JSESSIONID=s1; Path=/' });
    }
    if (!cookie.includes('JSESSIONID=s1')) return new Response(null, { status: 403 });
    if (path === 'captcha.do') return new Response(new Uint8Array([1, 2, 3]), { headers: { 'Content-Type': 'image/png' } });
    if (path === 'login.do') {
      const data = Buffer.from(form.get('encData')!, 'base64');
      const plain = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt(algorithm, keys.privateKey, data)));
      const accepted = form.get('captcha') === '1234' && plain.idNo === identity.idNumber && plain.birthday === '0731';
      return accepted
        ? new Response(null, { status: 302, headers: { Location: 'index.do', 'Set-Cookie': 'signed=1' } })
        : page(loginPage());
    }
    submitted.push(form.getAll('event_ids'));
    return page('<section class="main">登錄成功</section>');
  };
  return { fetch, submitted };
}

describe('feib connector', () => {
  it('signs in with the code and submits the chosen campaigns', async () => {
    const bank = createBank();
    const connector = createFeibConnector(bank.fetch);
    const { state, challenge } = await connector.open();
    expect(challenge?.image).toBe('data:image/png;base64,AQID');

    const verified = await connector.verify(state, identity, '1234');
    expect(verified.campaigns).toEqual([
      { id: '71', name: '百貨分期 滿萬送百', registered: false },
      { id: '72', name: '保費分期', registered: true },
    ]);

    const { outcome } = await connector.submit(verified.state, ['71']);
    expect(outcome).toBe('registered');
    expect(bank.submitted).toEqual([['71']]);
  });

  it('reports a rejected code', async () => {
    const connector = createFeibConnector(createBank().fetch);
    const { state } = await connector.open();
    await expect(connector.verify(state, identity, '0000')).rejects.toMatchObject({ code: 'code-rejected' });
  });

  it('marks an overloaded bank as retryable', async () => {
    const connector = createFeibConnector(async () => new Response(null, { status: 503 }));
    await expect(connector.open()).rejects.toMatchObject({ code: 'bank-busy', retryable: true });
  });
});
