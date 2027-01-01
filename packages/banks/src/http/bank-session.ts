import { CatcherError } from '@catcher/core';

export interface BankSession {
  cookies: Record<string, string>;
  fields: Record<string, string>;
}

export interface BankResponse {
  url: string;
  text(): string;
  dataUrl(): string;
}

export type BankReply = Pick<Response, 'status' | 'ok' | 'headers' | 'arrayBuffer'>;

export type Fetch = (url: string, init: RequestInit) => Promise<BankReply>;

const timeout = 12_000;
const maxRedirects = 5;
const userAgent =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';

const isRedirect = (status: number) => status >= 300 && status < 400;

function storeCookies(cookies: Record<string, string>, headers: Headers) {
  for (const header of headers.getSetCookie()) {
    const [pair] = header.split(';');
    const separator = pair.indexOf('=');
    cookies[pair.slice(0, separator).trim()] = pair.slice(separator + 1).trim();
  }
}

function toBase64(bytes: Uint8Array) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

async function send(fetch: Fetch, url: string, init: RequestInit) {
  const signal = AbortSignal.timeout(timeout);
  try {
    const response = await fetch(url, { ...init, redirect: 'manual', signal });
    return { response, bytes: new Uint8Array(await response.arrayBuffer()) };
  } catch {
    throw signal.aborted
      ? new CatcherError('timeout', '銀行沒有在時間內回應')
      : new CatcherError('unreachable', '目前連不上銀行');
  }
}

export async function request(
  fetch: Fetch,
  session: BankSession,
  url: string,
  form?: Record<string, string> | URLSearchParams | string,
  headers?: Record<string, string>,
): Promise<BankResponse> {
  let target = url;
  let body = typeof form === 'object' ? new URLSearchParams(form) : form;
  for (let redirects = 0; redirects <= maxRedirects; redirects += 1) {
    const { response, bytes } = await send(fetch, target, {
      method: body ? 'POST' : 'GET',
      body,
      headers: {
        ...headers,
        ...(body && { Origin: new URL(target).origin }),
        'User-Agent': userAgent,
        'Accept-Language': 'zh-TW,zh;q=0.9',
        Cookie: Object.entries(session.cookies)
          .map(([name, value]) => `${name}=${value}`)
          .join('; '),
      },
    });
    storeCookies(session.cookies, response.headers);
    const location = response.headers.get('Location');
    if (isRedirect(response.status) && location) {
      const next = new URL(location, target);
      if (next.origin !== new URL(url).origin) throw new CatcherError('page-changed', '銀行的登錄頁面已經變更');
      target = next.href;
      body = undefined;
      continue;
    }
    if (response.status === 429 || response.status >= 500) throw new CatcherError('bank-busy', '銀行系統忙碌中');
    if (response.status === 401) throw new CatcherError('session-expired', '與銀行的連線已過期');
    if (!response.ok) throw new CatcherError('page-changed', '銀行的登錄頁面已經變更');
    return {
      url: target,
      text: () => new TextDecoder().decode(bytes),
      dataUrl: () => `data:${response.headers.get('Content-Type')?.split(';')[0] ?? 'image/png'};base64,${toBase64(bytes)}`,
    };
  }
  throw new CatcherError('bank-busy', '銀行系統忙碌中');
}
