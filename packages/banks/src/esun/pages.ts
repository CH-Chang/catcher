import type { Campaign } from '@catcher/core';
import { parse } from 'node-html-parser';
import { taipeiTime } from '../http/taipei-time';

export const isSignedIn = (html: string) => html.includes('id="activitySectionBtn"');

export const isLoginPage = (html: string) => html.includes('id="identifyForm"');

export const readCampaigns = (html: string, now = Date.now()): Campaign[] =>
  parse(html)
    .querySelectorAll('tr')
    .flatMap((row) => {
      const name = row.querySelector('.activityName')?.text.trim();
      const button = row.querySelector('.fitBtn');
      if (!name || !button) return [];
      const id = button.getAttribute('value') || name;
      if (button.getAttribute('onclick')?.startsWith('activityLogin')) return [{ id, name, registered: false }];
      const [, year, month, day] = /(\d{4})\/(\d\d)\/(\d\d)/.exec(row.querySelector('.activityInfo')?.text ?? '') ?? [];
      const opening = year && taipeiTime(year, month, day);
      return opening && opening.getTime() > now ? [{ id, name, registered: false, opensAt: opening.toISOString() }] : [];
    });

export function isAccepted(text: string) {
  try {
    return JSON.parse(text).RC === 'OK';
  } catch {
    return false;
  }
}
