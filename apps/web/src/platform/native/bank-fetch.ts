import { registerPlugin } from '@capacitor/core';
import type { BankReply } from '@catcher/banks';

interface BankHttp {
  send(request: {
    url: string;
    method: string;
    headers: Record<string, string>;
    body?: string;
  }): Promise<{ status: number; headers: [string, string][]; body: string }>;
}

const bankHttp = registerPlugin<BankHttp>('BankHttp');

const cancelled = (signal: AbortSignal) =>
  new Promise<never>((_, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true }));

const decode = (text: string) => Uint8Array.from(atob(text), (character) => character.charCodeAt(0));

export async function bankFetch(url: string, { method = 'GET', headers, body, signal }: RequestInit): Promise<BankReply> {
  const sending = bankHttp.send({
    url,
    method,
    headers: {
      ...(body instanceof URLSearchParams && { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' }),
      ...(headers as Record<string, string>),
    },
    body: body?.toString(),
  });
  const reply = await (signal ? Promise.race([sending, cancelled(signal)]) : sending);
  return {
    status: reply.status,
    ok: reply.status >= 200 && reply.status < 300,
    headers: new Headers(reply.headers),
    arrayBuffer: async () => decode(reply.body).buffer,
  };
}
