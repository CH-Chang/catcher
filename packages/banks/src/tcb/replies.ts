import { CatcherError, type Campaign, type Outcome } from '@catcher/core';

export interface Activity {
  activityName: string;
  activityStartDate: string | number;
  activityFull: boolean;
  activityReg: boolean;
}

export interface Reply<T> {
  result?: T;
  outcome?: Outcome;
}

interface Envelope<T> {
  code: string | number;
  message?: string;
  errorResult?: unknown;
  result?: T;
}

const succeeded = '0';
const signedOut = 'UAA1024';

const outcomes: Record<string, Outcome> = { alreadyReg: 'registered', overActivityLimitNo: 'full' };

function parse<T>(text: string): Envelope<T> {
  try {
    return JSON.parse(text);
  } catch {
    throw new CatcherError('page-changed', '合作金庫的登錄頁面已經變更');
  }
}

export function readReply<T>(text: string): Reply<T> {
  const { code, message, errorResult, result } = parse<T>(text);
  if (String(code) === succeeded) return { result };
  if (code === signedOut) throw new CatcherError('session-expired', '與銀行的連線已過期');
  const reason = String(errorResult).split('.').pop()!;
  if (reason === 'noActivity') return {};
  if (Object.hasOwn(outcomes, reason)) return { outcome: outcomes[reason] };
  if (reason === 'gCodeError') throw new CatcherError('code-rejected', '驗證碼不正確');
  throw new CatcherError('invalid', message || '合作金庫沒有接受這次登錄');
}

export const idOf = ({ activityName, activityStartDate }: Activity) => `${activityName} ${activityStartDate}`;

export const toCampaigns = (activities: Activity[]): Campaign[] =>
  activities
    .filter(({ activityFull, activityReg }) => activityReg || !activityFull)
    .map((activity) => ({ id: idOf(activity), name: activity.activityName, registered: activity.activityReg }));
