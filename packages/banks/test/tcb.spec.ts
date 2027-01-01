import { describe, expect, it } from 'vitest';
import type { Fetch } from '../src/http/bank-session';
import { createTcbConnector } from '../src/tcb/connector';
import { readReply } from '../src/tcb/replies';

const identity = { idNumber: 'A123456789', birthday: '1990-07-31' };

const activity = (activityName: string, activityFull = false, activityReg = false) => ({
  activityNo: `no-${activityName}`,
  activityName,
  activityStartDate: 1798732800000,
  activityFull,
  activityReg,
});

const failure = (key: string) => JSON.stringify({ code: '9999', message: '訊息', errorResult: `creditCardActivityRegSet.${key}` });

function createBank(reply: object) {
  const requests: { path: string; token: string; body: string }[] = [];
  const fetch: Fetch = async (url, { method, body, headers }) => {
    const path = new URL(url).pathname.split('/').pop()!;
    if (method === 'GET') {
      if (path === 'graphCode') return new Response('jpg', { headers: { 'Content-Type': 'image/jpeg' } });
      return new Response('', { headers: { 'Set-Cookie': 'XSRF-TOKEN=token; Path=/' } });
    }
    requests.push({ path, token: (headers as Record<string, string>)['X-XSRF-TOKEN'], body: String(body) });
    if (path === 'doBtnConfirmAction') return Response.json(reply);
    const result = [activity('網購'), activity('加油', true), activity('旅遊', true, true)];
    return Response.json({ code: '0', result });
  };
  return { connector: createTcbConnector(fetch), requests };
}

describe('tcb connector', () => {
  it('lists campaigns and sends the whole activity back with its code', async () => {
    const { connector, requests } = createBank({ code: '0', result: true });
    const opened = await connector.open();
    expect(opened.challenge).toBeNull();
    const { state, campaigns } = await connector.verify(opened.state, identity, '');
    expect(campaigns.map(({ name, registered }) => ({ name, registered }))).toEqual([
      { name: '網購', registered: false },
      { name: '旅遊', registered: true },
    ]);
    const asked = await connector.challenge!(state, campaigns[0].id);
    expect(asked.challenge).toMatchObject({ image: `data:image/jpeg;base64,${btoa('jpg')}`, length: 4 });
    expect((await connector.submit(asked.state, [campaigns[0].id], 'ab12')).outcome).toBe('registered');
    expect(requests.map(({ path, token }) => ({ path, token }))).toEqual([
      { path: 'doBtnQueryRegListAction', token: 'token' },
      { path: 'doBtnConfirmAction', token: 'token' },
    ]);
    expect(requests[0].body).toBe(identity.idNumber);
    expect(JSON.parse(requests[1].body)).toEqual({
      customerId: identity.idNumber,
      creditCardActivity: activity('網購'),
      graphCode: 'AB12',
    });
  });

  it('reads what the bank answered', () => {
    expect(readReply(failure('error.biz.overActivityLimitNo'))).toEqual({ outcome: 'full' });
    expect(readReply(failure('error.biz.alreadyReg'))).toEqual({ outcome: 'registered' });
    expect(readReply(failure('msg.error.noActivity'))).toEqual({});
    expect(() => readReply(failure('msg.error.gCodeError'))).toThrow('驗證碼不正確');
    expect(() => readReply(failure('msg.error.customer'))).toThrow('訊息');
    expect(() => readReply('<html>')).toThrow('已經變更');
  });
});
