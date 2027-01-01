import { CatcherError, type Campaign, type Outcome } from '@catcher/core';
import { parse } from 'node-html-parser';

const hiddenField = (html: string, name: string) =>
  new RegExp(`addHiddenField\\(\\$\\('#chkForm'\\),\\s*'${name}',\\s*'([^']*)'\\)`).exec(html)?.[1];

export function readLoginFields(html: string): Record<string, string> {
  const [keyId, pubKey, encMode] = ['keyId', 'pubKey', 'encMode'].map((name) => hiddenField(html, name));
  if (!keyId || !pubKey || !encMode) throw new CatcherError('page-changed', '遠東商銀的登錄頁面已經變更');
  return { keyId, pubKey, encMode };
}

export const isSignedIn = (html: string) => /var checkLogin = '[^']+'/.test(html);

export function readCampaigns(html: string): Campaign[] {
  return parse(html)
    .querySelectorAll('input[name=event_ids]')
    .map((input) => {
      const row = input.closest('.sort') ?? input.closest('tr') ?? input.closest('li') ?? input.parentNode ?? input;
      return {
        id: input.getAttribute('value') ?? '',
        name: row.structuredText.replace(/\s+/g, ' ').trim(),
        registered: input.hasAttribute('disabled') && input.hasAttribute('checked'),
      };
    })
    .filter(({ id, name }) => id && name);
}

export function readOutcome(html: string): Outcome {
  const text = parse(html).querySelector('.main')?.structuredText ?? '';
  if (/登錄成功|完成登錄|已登錄/.test(text)) return 'registered';
  return /額滿/.test(text) ? 'full' : 'unconfirmed';
}
