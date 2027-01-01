import { CatcherError } from '@catcher/core';

const payloadKey = 'SCSB-PAYLOAD-KEY';
const success = 'S0001';
const expiredCodes = new Set(['E4194', 'E9401']);

const mask = (bytes: Uint8Array) => bytes.map((byte, index) => byte ^ payloadKey.charCodeAt(index % payloadKey.length));

export const encodeData = (data: object) =>
  btoa(String.fromCharCode(...mask(new TextEncoder().encode(JSON.stringify(data)))));

const decodeData = (data: string) =>
  JSON.parse(new TextDecoder().decode(mask(Uint8Array.from(atob(data), (character) => character.charCodeAt(0)))));

interface Reply {
  ResponseCode: string;
  ResponseMessage: string;
  ResponseData: unknown;
}

function parseReply(text: string): Reply {
  try {
    const reply: Reply = JSON.parse(text);
    return typeof reply.ResponseData === 'string' ? { ...reply, ResponseData: decodeData(reply.ResponseData) } : reply;
  } catch {
    throw new CatcherError('page-changed', '上海商銀的登錄頁面已經變更');
  }
}

export function readData<T>(text: string): T {
  const { ResponseCode, ResponseMessage, ResponseData } = parseReply(text);
  if (expiredCodes.has(ResponseCode)) throw new CatcherError('session-expired', '與銀行的連線已過期');
  if (ResponseCode !== success) throw new CatcherError('invalid', ResponseMessage || '上海商銀沒有接受這次查詢');
  return ResponseData as T;
}
