import { createDecipheriv } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import type { Fetch } from '../src/http/bank-session';
import { createLandbankConnector } from '../src/landbank/connector';
import { toCampaigns, type CardEvent } from '../src/landbank/replies';

const identity = { idNumber: 'A123456789', birthday: '1990-07-31' };

function decrypt(text: string) {
  const bytes = Buffer.from(text, 'base64url');
  const decipher = createDecipheriv('aes-256-cbc', 'a8Fv9Lx2Qz7Wm3Tn6Yb4Kd1Jc0Hs5ErV', bytes.subarray(0, 16));
  return decipher.update(bytes.subarray(16)).toString() + decipher.final().toString();
}

const event = (eventId: number, name: string, rest: Partial<CardEvent> = {}): CardEvent => ({ eventId, name, eventType: 'A', ...rest });

function createBank({ accepts = true } = {}) {
  const events = [event(1, '超商回饋'), event(2, '網購回饋', { registerLimit: 10, currentRegister: 10 }), event(3, '來店禮', { eventType: 'B' })];
  const registry: CardEvent[] = [];
  const fetch: Fetch = async (url, init) => {
    const path = new URL(url).pathname.split('/').slice(2);
    const token = new Headers(init.headers).get('Authorization');
    if (init.method === 'GET') return Response.json({ filePath: 'AQID', code: 'captcha-id' });
    if (path[0] === 'SysCaptcha') {
      const { captchaId, CustomerId } = JSON.parse(String(init.body));
      const isRight = decrypt(path[1]) === '1234' && captchaId === 'captcha-id' && decrypt(CustomerId) === identity.idNumber;
      return Response.json(isRight ? { captchaToken: 'checked' } : { message: '驗證碼錯誤' });
    }
    const body = JSON.parse(Buffer.from(String(init.body), 'base64').toString());
    if (path[1] === 'VerifiedLoginbybirth') {
      const isKnown = token === 'Bearer checked' && body.rqBody.birthDay === '19900731';
      return Response.json(isKnown ? { result: true, token: 'signed' } : { result: false, message: 'idNum' });
    }
    if (token !== 'Bearer signed') return new Response('', { status: 401 });
    if (path[1] === 'SaveEvent') {
      if (accepts) registry.push(...events.filter(({ eventId }) => body.some((chosen: CardEvent) => chosen.eventId === eventId)));
      return Response.json({ message: '' });
    }
    return Response.json(path[1] === 'GetRegistryEvent' ? registry : events);
  };
  return fetch;
}

async function signIn(fetch: Fetch) {
  const connector = createLandbankConnector(fetch);
  const { state } = await connector.open();
  return { connector, ...(await connector.verify(state, identity, '1234')) };
}

describe('landbank connector', () => {
  it('registers and confirms it from the registered list', async () => {
    const { connector, state, campaigns } = await signIn(createBank());
    expect(campaigns).toEqual([{ id: '1', name: '超商回饋', registered: false }]);
    expect((await connector.submit(state, ['1'])).outcome).toBe('registered');
    expect((await connector.listCampaigns(state)).campaigns).toEqual([{ id: '1', name: '超商回饋', registered: true }]);
  });

  it('does not claim success when nothing was registered', async () => {
    const { connector, state } = await signIn(createBank({ accepts: false }));
    expect((await connector.submit(state, ['1'])).outcome).toBe('unconfirmed');
    expect((await connector.submit(state, ['2'])).outcome).toBe('full');
  });

  it('knows which campaigns are upcoming or over', () => {
    const now = Date.parse('2027-01-10T12:00:00+08:00');
    const events = [
      event(1, '即將開放', { startDate: '2027-01-15T00:00:00' }),
      event(2, '最後一天', { endDate: '2027-01-10T00:00:00' }),
      event(3, '已結束', { endDate: '2027-01-09T00:00:00' }),
    ];
    expect(toCampaigns(events, [event(4, '去年的', { endDate: '2026-12-31' })], now)).toEqual([
      { id: '1', name: '即將開放', registered: false, opensAt: '2027-01-14T16:00:00.000Z' },
      { id: '2', name: '最後一天', registered: false },
    ]);
  });

  it('separates a wrong code from an unknown cardholder', async () => {
    const connector = createLandbankConnector(createBank());
    const { state } = await connector.open();
    await expect(connector.verify(state, identity, '0000')).rejects.toMatchObject({ code: 'code-rejected', message: '驗證碼錯誤' });
    await expect(connector.verify(state, { ...identity, birthday: '1990-08-01' }, '1234')).rejects.toMatchObject({ code: 'invalid' });
    await expect(connector.listCampaigns(state)).rejects.toMatchObject({ code: 'session-expired' });
  });
});
