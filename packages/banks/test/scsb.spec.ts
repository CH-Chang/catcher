import { describe, expect, it } from 'vitest';
import type { Fetch } from '../src/http/bank-session';
import { createScsbConnector } from '../src/scsb/connector';
import { encodeData } from '../src/scsb/payload';

const identity = { idNumber: 'A123456789', birthday: '1990-07-31' };
const key = 'SCSB-PAYLOAD-KEY';
const decode = (data: string) =>
  JSON.parse(Buffer.from(Buffer.from(data, 'base64').map((byte, index) => byte ^ key.charCodeAt(index % key.length))).toString());

function createBank({ accepts = true, expired = false } = {}) {
  const statuses: Record<string, string> = { 餐飲回饋: '', 超市回饋: '0', 百貨回饋: '1' };
  let round = 0;
  const reply = (data: unknown, code = 'S0001', message = '') =>
    Response.json({ ResponseCode: code, ResponseMessage: message, ResponseData: data && encodeData(data) });
  const fetch: Fetch = async (url, init) => {
    if (url.endsWith('/page')) return new Response('', { headers: { 'Set-Cookie': 'JSESSIONID=s1' } });
    const form = decode(JSON.parse(String(init.body)).Data);
    if (url.endsWith('/auth')) return reply(null);
    if (expired) return reply(null, 'E4194');
    if (url.endsWith('/begin')) {
      if (form.CUST_ID !== identity.idNumber || form.BIRTHDAY !== '1990/07/31') return reply(null, 'E0001', '查無資料');
      if (form.LOGIN_PROJECT !== '0') return reply(null, 'E0002', '目前沒有活動');
      round += 1;
      return reply({
        ACTIVITY_TABLE_LIST: Object.entries(statuses).map(([name, STATUS]) => ({ UUID: `${round}-${name}`, ACTIVITYNAME: name, STATUS })),
      });
    }
    for (const uuid of form.UUID) {
      const [issued, name] = uuid.split('-');
      if (accepts && Number(issued) === round) statuses[name] = '0';
    }
    return reply({ RESULT_LIST: [] });
  };
  return fetch;
}

async function signIn(fetch: Fetch) {
  const connector = createScsbConnector(fetch);
  const { state } = await connector.open();
  return { connector, ...(await connector.verify(state, identity, '')) };
}

describe('scsb connector', () => {
  it('needs no code, lists campaigns, and confirms the registration from the list', async () => {
    const { connector, state, campaigns } = await signIn(createBank());
    expect(campaigns).toEqual([
      { id: '0:餐飲回饋', name: '餐飲回饋', registered: false },
      { id: '0:超市回饋', name: '超市回饋', registered: true },
    ]);
    expect((await connector.submit(state, ['0:餐飲回饋'])).outcome).toBe('registered');
  });

  it('does not claim success when the list stays unchanged', async () => {
    const { connector, state } = await signIn(createBank({ accepts: false }));
    expect((await connector.submit(state, ['0:餐飲回饋'])).outcome).toBe('unconfirmed');
    expect((await connector.submit(state, ['0:百貨回饋'])).outcome).toBe('full');
    expect((await connector.submit(state, ['0:已下架'])).outcome).toBe('unconfirmed');
  });

  it('explains a rejected identity and notices an expired session', async () => {
    const connector = createScsbConnector(createBank());
    const { state } = await connector.open();
    await expect(connector.verify(state, { ...identity, birthday: '1990-08-01' }, '')).rejects.toMatchObject({
      code: 'invalid',
      message: '查無資料',
    });
    await expect(createScsbConnector(createBank({ expired: true })).verify(state, identity, '')).rejects.toMatchObject({
      code: 'session-expired',
    });
  });
});
