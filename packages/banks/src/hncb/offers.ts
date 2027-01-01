import type { Campaign } from '@catcher/core';
import { parse } from 'node-html-parser';
import { taipeiTime } from '../http/taipei-time';

export interface Offer {
  campaign: Campaign;
  isFull: boolean;
  promotion?: { id: string; encodedName: string; isLimited: string };
}

const closedLabel = '未開放登錄';

const decode = (raw: string) => new TextDecoder('big5').decode(Uint8Array.from(raw, (char) => char.charCodeAt(0)));

const encode = (raw: string) => raw.replace(/[^\w.*-]/g, (char) => `%${char.charCodeAt(0).toString(16).padStart(2, '0')}`);

function readOffer(raw: string, now: number): Offer[] {
  const html = decode(raw);
  const name = parse(/class="title2">(.*?)<\/div>/s.exec(html)?.[1] ?? '').text.trim();
  const isFull = /剩餘名額\s*0\s/.test(html);
  const [, id, encodedName, isLimited, needsOtp] =
    /assignPROMOTE\('(.*?)','.*?','.*?','(.*?)','(\w*)','(\w*)'\)/.exec(raw) ?? [];
  if (id) {
    if (needsOtp === 'Y') return [];
    return [{ campaign: { id, name, registered: false }, isFull, promotion: { id, encodedName: encode(encodedName), isLimited } }];
  }
  const [, year, month, day] = /登錄期間：(\d{4})-(\d\d)-(\d\d)/.exec(html) ?? [];
  if (!year || !html.includes(closedLabel)) return [];
  const opening = taipeiTime(year, month, day);
  const timing = opening.getTime() > now ? { opensAt: opening.toISOString() } : { upcoming: true };
  return [{ campaign: { id: name, name, registered: false, ...timing }, isFull }];
}

export const readOffers = (dataUrl: string, now = Date.now()) =>
  atob(dataUrl.slice(dataUrl.indexOf(',') + 1))
    .split('<div class="item ')
    .slice(1)
    .flatMap((raw) => readOffer(raw, now));
