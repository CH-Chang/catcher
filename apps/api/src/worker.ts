import { banks, createConnectors } from '@catcher/banks';
import { createDemoConnector, demo } from '@catcher/banks/demo';
import { createGateway, sendReminders, type Dependencies } from '@catcher/core';
import { createD1Driver, createSqlRepositories, type D1Client } from '@catcher/storage/sql';
import { createApp, type CodeReader } from './app';
import { createGoogleVisionReader, createWorkersAiReader, type AiClient } from './code-readers';
import { createGoogleVerifier } from './google-identity';
import { createSessionSeal } from './session-seal';
import { createWebPush } from './web-push';

interface Env {
  DB: D1Client;
  REQUEST_LIMIT: { limit(options: { key: string }): Promise<{ success: boolean }> };
  GOOGLE_CLIENT_ID: string;
  SESSION_SECRET: string;
  VAPID_KEY: string;
  AI?: AiClient;
  CODE_READER?: CodeReader;
  GOOGLE_VISION_KEY?: string;
  DEMO_BANK?: string;
  LOCAL_SIGN_IN?: string;
}

const openRepositories = (env: Env) => createSqlRepositories(createD1Driver(env.DB));

const openWebPush = (env: Env) => createWebPush(env.VAPID_KEY, 'https://github.com/CH-Chang/catcher');

const localUser = { id: 'local', name: '本機測試', email: '', picture: '' };

const allowsLocalSignIn = (env: Env, url: string) => env.LOCAL_SIGN_IN === 'true' && new URL(url).hostname === 'localhost';

function createCodeReader({ AI, CODE_READER, GOOGLE_VISION_KEY }: Env) {
  if (CODE_READER === 'workers-ai' && AI) return createWorkersAiReader(AI);
  if (CODE_READER === 'google-vision' && GOOGLE_VISION_KEY) return createGoogleVisionReader(GOOGLE_VISION_KEY);
  return null;
}

function createServer(env: Env, isLocal: boolean) {
  const connectors = createConnectors((url, init) => fetch(url, init));
  const dependencies: Dependencies = {
    repositories: openRepositories(env),
    banks: env.DEMO_BANK ? [demo, ...banks] : banks,
    connectors: env.DEMO_BANK ? { ...connectors, demo: createDemoConnector() } : connectors,
    seal: createSessionSeal(env.SESSION_SECRET),
    createId: () => crypto.randomUUID(),
    now: () => new Date(),
  };
  return createApp({
    googleClientId: env.GOOGLE_CLIENT_ID,
    localUser: isLocal ? localUser : null,
    pushKey: openWebPush(env).publicKey,
    codeReader: env.CODE_READER ?? 'off',
    readCode: createCodeReader(env),
    sessionSecret: env.SESSION_SECRET,
    secureCookies: true,
    verifyGoogle: createGoogleVerifier(env.GOOGLE_CLIENT_ID),
    allowRequest: async (key) => (await env.REQUEST_LIMIT.limit({ key })).success,
    openGateway: (userId) => createGateway(dependencies, userId),
  });
}

let server: ReturnType<typeof createServer> | undefined;

export default {
  fetch(request: Request, env: Env) {
    server ??= createServer(env, allowsLocalSignIn(env, request.url));
    return server.fetch(request);
  },
  async scheduled(_event: unknown, env: Env) {
    await sendReminders(openRepositories(env), openWebPush(env).push, new Date());
  },
};
