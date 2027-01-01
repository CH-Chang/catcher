import { CatcherError, type ErrorCode, type Gateway } from '@catcher/core';
import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { secureHeaders } from 'hono/secure-headers';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { User, VerifyGoogle } from './google-identity';
import type { ReadCode } from './code-readers';
import { findProcedure } from './procedures';
import { createSessions, sessionLifetime } from './sessions';

export type CodeReader = 'off' | 'browser' | 'workers-ai' | 'google-vision';

export interface AppOptions {
  googleClientId: string;
  localUser: User | null;
  pushKey: string;
  codeReader: CodeReader;
  readCode: ReadCode | null;
  sessionSecret: string;
  secureCookies: boolean;
  verifyGoogle: VerifyGoogle;
  allowRequest: (key: string) => Promise<boolean>;
  openGateway: (userId: string) => Gateway;
}

const imagePattern = /^data:image\/[\w.+-]+;base64,[\w+/]+={0,2}$/;

const statuses: Record<ErrorCode, ContentfulStatusCode> = {
  invalid: 400,
  'signed-out': 401,
  'not-found': 404,
  'code-rejected': 409,
  'session-expired': 409,
  'too-many-requests': 429,
  unexpected: 500,
  'page-changed': 502,
  unreachable: 502,
  'bank-busy': 503,
  timeout: 504,
};

export function createApp(options: AppOptions) {
  const { googleClientId, localUser, pushKey, codeReader, readCode, sessionSecret, secureCookies } = options;
  const { verifyGoogle, allowRequest, openGateway } = options;
  const sessions = createSessions(sessionSecret);
  const cookieName = secureCookies ? '__Host-session' : 'session';
  const cookie = { path: '/', httpOnly: true, sameSite: 'Lax', secure: secureCookies } as const;
  const app = new Hono().basePath('/api');

  app.use(secureHeaders());
  app.use(bodyLimit({ maxSize: 128 * 1024 }));
  app.use(async (c, next) => {
    c.header('Cache-Control', 'no-store');
    if (c.req.method === 'POST' && !c.req.header('Content-Type')?.startsWith('application/json')) {
      throw new CatcherError('invalid', '僅接受 JSON');
    }
    await next();
  });

  app.onError((error, c) => {
    if (error instanceof CatcherError) {
      return c.json({ code: error.code, message: error.message }, statuses[error.code]);
    }
    console.error(error.name);
    return c.json({ code: 'unexpected', message: '系統發生錯誤，請稍後再試' }, 500);
  });

  app.get('/config', (c) => c.json({ googleClientId, pushKey, codeReader, localSignIn: localUser !== null }));

  app.get('/session', async (c) => c.json(await sessions.read(getCookie(c, cookieName))));

  app.post('/session', async (c) => {
    const body = await c.req.json<{ credential?: unknown } | null>().catch(() => null);
    const user =
      localUser ??
      (await verifyGoogle(String(body?.credential)).catch(() => {
        throw new CatcherError('signed-out', 'Google 登入驗證失敗');
      }));
    setCookie(c, cookieName, await sessions.issue(user), { ...cookie, maxAge: sessionLifetime });
    return c.json(user);
  });

  app.delete('/session', (c) => {
    deleteCookie(c, cookieName, cookie);
    return c.body(null, 204);
  });

  const authorize = async (c: Context) => {
    const user = await sessions.read(getCookie(c, cookieName));
    if (!(await allowRequest(user.id))) throw new CatcherError('too-many-requests', '操作太頻繁，請稍後再試');
    return user;
  };

  app.post('/code', async (c) => {
    await authorize(c);
    if (!readCode) throw new CatcherError('not-found', '沒有啟用伺服器辨識');
    const body = await c.req.json<{ image?: unknown } | null>().catch(() => null);
    const image = String(body?.image);
    if (!imagePattern.test(image)) throw new CatcherError('invalid', '圖片格式不正確');
    return c.json({ code: await readCode(image) });
  });

  app.post('/:group/:method', async (c) => {
    const user = await authorize(c);
    const { group, method } = c.req.param();
    const procedure = findProcedure(group, method);
    if (!procedure) throw new CatcherError('not-found', '找不到此功能');
    const args = procedure.safeParse(await c.req.json().catch(() => null));
    if (!args.success) throw new CatcherError('invalid', '輸入資料格式不正確');
    const methods = openGateway(user.id)[group as keyof Gateway] as unknown as Record<
      string,
      (...values: unknown[]) => Promise<unknown>
    >;
    return c.json((await methods[method](...args.data)) ?? null);
  });

  return app;
}
