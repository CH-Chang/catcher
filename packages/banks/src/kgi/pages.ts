import { CatcherError, type Campaign, type Outcome } from '@catcher/core';
import { parse, type HTMLElement } from 'node-html-parser';
import { taipeiTime } from '../http/taipei-time';

const halfYear = 183 * 86_400_000;

const valueOf = (root: HTMLElement, selector: string, attribute = 'value') => root.querySelector(selector)?.getAttribute(attribute);

export function readLoginPage(html: string) {
  const root = parse(html);
  const image = valueOf(root, '#CaptchaImg', 'src');
  const captcha = valueOf(root, '#Captcha');
  const token = valueOf(root, 'input[name=__RequestVerificationToken]');
  if (!image || !captcha || !token) throw new CatcherError('page-changed', '凱基銀行的登錄頁面已經變更');
  return { image, fields: { captcha, token } };
}

export const readSystemId = (html: string) => valueOf(parse(html), '#fldSysid');

function readOpening(text: string, now: number) {
  const [, month, day, time] = /(\d+)\/(\d+) (\d+:\d+)/.exec(text) ?? [];
  if (!month) return null;
  const year = new Date(now).getFullYear();
  const age = now - taipeiTime(year, month, day, time).getTime();
  const nearestYear = Math.abs(age) > halfYear ? year + Math.sign(age) : year;
  return taipeiTime(nearestYear, month, day, time);
}

export const readCampaigns = (html: string, now = Date.now()): Campaign[] =>
  parse(html)
    .querySelectorAll('.accordion__item--campaign')
    .flatMap((row) => {
      const input = row.querySelector('input');
      const id = input?.getAttribute('value');
      const name = row.querySelector('.campaign-title')?.text.trim();
      if (!id || !name) return [];
      if (!input!.hasAttribute('disabled')) return [{ id, name, registered: false }];
      const opening = readOpening(row.querySelector('label')!.text.split('登錄時間')[1] ?? '', now);
      return opening && opening.getTime() > now ? [{ id, name, registered: false, opensAt: opening.toISOString() }] : [];
    });

export function readOutcome(html: string): Outcome {
  const { text } = parse(html);
  if (/登錄成功|完成登錄|已登錄/.test(text) && !/失敗|未成功/.test(text)) return 'registered';
  return /額滿/.test(text) ? 'full' : 'unconfirmed';
}
