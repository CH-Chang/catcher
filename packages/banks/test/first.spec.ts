import { constants, createDecipheriv, generateKeyPairSync, privateDecrypt } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { createFirstConnector } from '../src/first/connector';
import type { Fetch } from '../src/http/bank-session';

const identity = { idNumber: 'A123456789', birthday: '1990-07-31' };
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const toHex = (value: string) => Buffer.from(value, 'base64url').toString('hex');
const { n, e } = publicKey.export({ format: 'jwk' });
const bankKey = { Exponent: toHex(e!), Modulus: toHex(n!) };

const decryptKey = (hex: string) =>
  privateDecrypt({ key: privateKey, padding: constants.RSA_PKCS1_PADDING }, Buffer.from(hex, 'hex'));

function decrypt(jData: string) {
  const { data, AESKey, AESIV } = JSON.parse(jData);
  const decipher = createDecipheriv('aes-128-cbc', decryptKey(AESKey), decryptKey(AESIV));
  return JSON.parse(decipher.update(data, 'base64', 'utf8') + decipher.final('utf8'));
}

const card = (id: string, name: string, label = 'aidx_1') => `<div class="card"><button id="btnLogin_${id}">登錄</button>
  <span id="lbLogin_${id}" class="${label}">已登錄</span><button class="btn btn-link">${name}</button></div>`;

const listPage = `<input name="__RequestVerificationToken" value="csrf"><div class="card"></div>
  ${card('2951', '寵物通路回饋')}${card('2947', '美妝通路回饋', '')}
  <script>var sendData = { CustID: '', ActCustID: 'holder', ActID: actno, Amount: '' };</script>`;

function createBank(reply: object = { RETURNCODE: '0000' }) {
  const submitted: object[] = [];
  let signedIn = false;
  const fetch: Fetch = async (url, init) => {
    const form = new URLSearchParams(init.body as URLSearchParams);
    switch (new URL(url).pathname.split('/').at(-1)) {
      case 'getPicToken':
        return Response.json({ token: 'pic', pic: 'AQID', value: '' });
      case 'checkPicToken': {
        const { token, answer } = JSON.parse(form.get('data')!);
        return Response.json({ RETURNCODE: token === 'pic' && answer === '1234' ? '0000' : '9999' });
      }
      case '_RSAKey2048':
        return new Headers(init.headers).has('Origin') ? Response.json(bankKey) : new Response('', { status: 404 });
      case 'sendCMSVRF0007':
        signedIn = decrypt(form.get('jData')!).CustID === identity.idNumber;
        return Response.json({ HEAD: { RETURNCODE: signedIn ? '0000' : '1001', RETURNDESC: '查無資料' } });
      case 'ca_login':
        return new Response(signedIn ? listPage : '');
      case 'sendCMSTXN0014':
        submitted.push({ ...decrypt(form.get('jData')!), token: form.get('__RequestVerificationToken') });
        return Response.json({ HEAD: reply });
      default:
        return new Response('');
    }
  };
  return { fetch, submitted };
}

async function signIn(bank: ReturnType<typeof createBank>) {
  const connector = createFirstConnector(bank.fetch);
  const { state } = await connector.open();
  return { connector, ...(await connector.verify(state, identity, '1234')) };
}

describe('first connector', () => {
  it('encrypts the identity, lists campaigns, and registers them', async () => {
    const bank = createBank();
    const { connector, state, campaigns } = await signIn(bank);
    expect(campaigns).toEqual([
      { id: '2951', name: '寵物通路回饋', registered: false },
      { id: '2947', name: '美妝通路回饋', registered: true },
    ]);
    expect((await connector.submit(state, ['2951'])).outcome).toBe('registered');
    expect(bank.submitted).toEqual([{ CustID: '', ActCustID: 'holder', ActID: '2951', Amount: '', token: 'csrf' }]);
  });

  it.each([
    [{ RETURNCODE: '1', RETURNDESC: '活動名額已額滿' }, 'full'],
    [{ RETURNCODE: '1', RETURNDESC: '系統忙碌' }, 'unconfirmed'],
  ])('reads the reply %j', async (reply, outcome) => {
    const { connector, state } = await signIn(createBank(reply));
    expect((await connector.submit(state, ['2951'])).outcome).toBe(outcome);
  });

  it('separates a wrong code from an unknown cardholder', async () => {
    const connector = createFirstConnector(createBank().fetch);
    const { state } = await connector.open();
    await expect(connector.verify(state, identity, '0000')).rejects.toMatchObject({ code: 'code-rejected' });
    await expect(connector.verify(state, { ...identity, idNumber: 'B123456780' }, '1234')).rejects.toMatchObject({
      code: 'invalid',
      message: '查無資料',
    });
    await expect(connector.listCampaigns(state)).rejects.toMatchObject({ code: 'session-expired' });
  });
});
