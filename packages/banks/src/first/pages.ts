import { CatcherError, type Campaign, type Outcome } from '@catcher/core';
import { parse } from 'node-html-parser';

interface Reply {
  HEAD: { RETURNCODE: string; RETURNDESC?: string };
}

const success = '0000';
const cardholder = /ActCustID['"]?\s*:\s*['"]([^'"]*)['"]/;

export function readJson<T>(text: string): T {
  try {
    return JSON.parse(text);
  } catch {
    throw new CatcherError('page-changed', '第一銀行的登錄頁面已經變更');
  }
}

export const isSuccess = (code: string) => code === success;

export const readReply = (text: string) => readJson<Reply>(text).HEAD;

export const isSignedIn = (html: string) => cardholder.test(html);

export const readFields = (html: string) => ({
  cardholder: cardholder.exec(html)?.[1] ?? '',
  token: parse(html).querySelector('input[name=__RequestVerificationToken]')?.getAttribute('value') ?? '',
});

export const readCampaigns = (html: string): Campaign[] =>
  parse(html)
    .querySelectorAll('.card')
    .flatMap((card) => {
      const id = card.querySelector('[id^=btnLogin_]')?.id.split('_')[1];
      const name = card.querySelector('.btn-link')?.text.trim();
      const label = card.querySelector('[id^=lbLogin_]');
      return id && name ? [{ id, name, registered: label !== null && !label.classList.contains('aidx_1') }] : [];
    });

export function readOutcome({ RETURNCODE, RETURNDESC = '' }: Reply['HEAD']): Outcome {
  if (isSuccess(RETURNCODE) || /已.{0,4}登錄|重複/.test(RETURNDESC)) return 'registered';
  return /額滿/.test(RETURNDESC) ? 'full' : 'unconfirmed';
}
