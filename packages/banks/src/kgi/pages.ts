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

export const isSignedIn = (html: string) => html.includes('id="fldSysid"');

const errorOf = (root: HTMLElement, field: string) =>
  root.querySelector(`.field-validation-error[data-valmsg-for=${field}]`)?.text.replace(/[*！]/g, '').trim();

export function readRejection(html: string) {
  const root = parse(html);
  if (!root.querySelector('#CaptchaImg')) return new CatcherError('page-changed', '凱基銀行的登錄頁面已經變更');
  const codeError = errorOf(root, 'CaptchaCode');
  if (codeError) return new CatcherError('code-rejected', codeError);
  const identityError = errorOf(root, 'Identity') ?? errorOf(root, 'Birthday');
  return new CatcherError('invalid', identityError || '凱基銀行不接受這組身分資料，請確認身分證字號與生日');
}

function readPeriod(row: HTMLElement, now: number) {
  const text = row.querySelector('label')?.text.split('登錄時間')[1] ?? '';
  return [...text.matchAll(/(\d+)\/(\d+) (\d+:\d+)/g)].map(([, month, day, time]) => {
    const year = new Date(now).getFullYear();
    const age = now - taipeiTime(year, month, day, time).getTime();
    return taipeiTime(Math.abs(age) > halfYear ? year + Math.sign(age) : year, month, day, time);
  });
}

const readRows = (html: string) =>
  parse(html)
    .querySelectorAll('.accordion__item--campaign')
    .map((row) => ({ row, input: row.querySelector('input'), name: row.querySelector('.campaign-title')?.text.trim() ?? '' }));

export const readCampaigns = (html: string, now = Date.now()): Campaign[] =>
  readRows(html).flatMap(({ row, input, name }) => {
    const id = input?.getAttribute('value');
    if (!id || !name) return [];
    if (!input!.hasAttribute('disabled')) return [{ id, name, registered: false }];
    const [opening] = readPeriod(row, now);
    return opening && opening.getTime() > now ? [{ id, name, registered: false, opensAt: opening.toISOString() }] : [];
  });

export const readRegistered = (html: string, now = Date.now()): Campaign[] =>
  readRows(html).flatMap(({ row, input, name }) => {
    const [, closing] = readPeriod(row, now);
    const isOver = closing !== undefined && closing.getTime() < now;
    return name && !isOver ? [{ id: input?.getAttribute('value') || name, name, registered: true }] : [];
  });

export function readOutcome(html: string): Outcome {
  const { text } = parse(html);
  if (/登錄成功|完成登錄|已登錄/.test(text) && !/失敗|未成功/.test(text)) return 'registered';
  return /額滿/.test(text) ? 'full' : 'unconfirmed';
}
