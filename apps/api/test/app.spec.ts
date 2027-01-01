import { createGateway, type BankInfo } from '@catcher/core';
import { createDemoConnector, demo } from '@catcher/banks/demo';
import { createKeyValueRepositories, createMemoryStorage } from '@catcher/storage/key-value';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp, type AppOptions } from '../src/app';
import { createSessionSeal } from '../src/session-seal';
import { createWebPush, isPushEndpoint } from '../src/web-push';

const secret = 'test-secret-with-enough-length-0123456789';
const banks: BankInfo[] = [demo];
const json = { 'Content-Type': 'application/json' };

let app: ReturnType<typeof createApp>;
let options: AppOptions;

beforeEach(() => {
  const dependencies = {
    repositories: createKeyValueRepositories(createMemoryStorage()),
    banks,
    connectors: { demo: createDemoConnector(0, 0) },
    seal: createSessionSeal(secret),
    createId: () => crypto.randomUUID(),
    now: () => new Date(),
  };
  options = {
    googleClientId: 'client',
    localUser: null,
    pushKey: 'key',
    codeReader: 'off',
    readCode: null,
    sessionSecret: secret,
    secureCookies: true,
    verifyGoogle: async (credential) => {
      if (!credential.startsWith('user-')) throw new Error('rejected');
      return { id: credential, name: credential, email: '', picture: '' };
    },
    allowRequest: async () => true,
    openGateway: (userId) => createGateway(dependencies, userId),
  };
  app = createApp(options);
});

async function signIn(credential: string) {
  const response = await app.request('/api/session', { method: 'POST', headers: json, body: JSON.stringify({ credential }) });
  return response.headers.get('Set-Cookie')?.split(';')[0] ?? '';
}

const call = (path: string, args: unknown[], cookie = '') =>
  app.request(`/api/${path}`, { method: 'POST', headers: { ...json, Cookie: cookie }, body: JSON.stringify(args) });

const identity = { idNumber: 'A123456789', birthday: '1990-07-31' };

describe('api', () => {
  it('rejects requests without a session', async () => {
    expect((await call('plans/list', [])).status).toBe(401);
    expect(await signIn('stranger')).toBe('');
  });

  it('signs in without Google only when a local user is configured', async () => {
    expect(await (await app.request('/api/config')).json()).toMatchObject({ localSignIn: false });
    app = createApp({ ...options, localUser: { id: 'local', name: '', email: '', picture: '' } });
    expect((await call('plans/list', [], await signIn(''))).status).toBe(200);
  });

  it('rejects unknown procedures and malformed input', async () => {
    const cookie = await signIn('user-a');
    expect((await call('plans/constructor', [], cookie)).status).toBe(404);
    expect((await call('plans/save', [{ name: 1 }], cookie)).status).toBe(400);
  });

  it('reads codes only for signed-in users when a reader is enabled', async () => {
    const image = 'data:image/png;base64,aW1hZ2U=';
    const read = (cookie: string, body: unknown) =>
      app.request('/api/code', { method: 'POST', headers: { ...json, Cookie: cookie }, body: JSON.stringify(body) });
    const cookie = await signIn('user-a');
    expect((await read(cookie, { image })).status).toBe(404);
    app = createApp({ ...options, codeReader: 'workers-ai', readCode: async () => '1234' });
    expect((await read('', { image })).status).toBe(401);
    expect((await read(cookie, { image: 'https://example.com/a.png' })).status).toBe(400);
    expect(await (await read(cookie, { image })).json()).toEqual({ code: '1234' });
    expect(await (await app.request('/api/config')).json()).toMatchObject({ codeReader: 'workers-ai' });
  });

  it('registers through the bank in separate requests', async () => {
    const cookie = await signIn('user-a');
    const { session, challenge } = await (await call('registration/open', ['demo'], cookie)).json();
    const code = [...decodeURIComponent(challenge.image).matchAll(/>(\d)<\/text>/g)].map(([, digit]) => digit).join('');

    const wrong = await call('registration/verify', ['demo', session, identity, '0'], cookie);
    expect(await wrong.json()).toMatchObject({ code: 'code-rejected' });

    const verified = await (await call('registration/verify', ['demo', session, identity, code], cookie)).json();
    const submitted = await call('registration/submit', ['demo', verified.session, [verified.campaigns[0].id], ''], cookie);
    expect(await submitted.json()).toMatchObject({ outcome: 'registered' });
  });

  it('keeps a bank session bound to its owner', async () => {
    const { session } = await (await call('registration/open', ['demo'], await signIn('user-a'))).json();
    const stolen = await call('registration/listCampaigns', ['demo', session], await signIn('user-b'));
    expect(await stolen.json()).toMatchObject({ code: 'session-expired' });
  });
});

describe('web push', () => {
  it('only accepts known push services', () => {
    expect(isPushEndpoint('https://fcm.googleapis.com/fcm/send/abc')).toBe(true);
    expect(isPushEndpoint('https://fcm.googleapis.com.evil.test/abc')).toBe(false);
    expect(isPushEndpoint('http://127.0.0.1/abc')).toBe(false);
  });

  it('derives the public key browsers expect', async () => {
    const { privateKey } = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const { publicKey } = createWebPush(JSON.stringify(await crypto.subtle.exportKey('jwk', privateKey)), 'https://catcher.test');
    expect(Buffer.from(publicKey, 'base64url')).toHaveLength(65);
  });
});
