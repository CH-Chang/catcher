import { CatcherError, type Campaign, type Outcome } from '@catcher/core';

export interface Reply {
  check: string;
  msg?: string;
  data?: CampaignRow[];
}

interface CampaignRow {
  CAMPAIGNID: string;
  AWARDID: string;
  CAMPAIGNNAME: string;
  AWARDITEM: string;
  SINGLE: string;
  checkbox: string;
}

const isRegistered = (text = '') => /已.{0,4}登錄|重複/.test(text);

export function readReply(text: string): Reply {
  try {
    const reply = JSON.parse(text);
    return typeof reply === 'string' ? JSON.parse(reply) : reply;
  } catch {
    throw new CatcherError('page-changed', '彰化銀行的登錄頁面已經變更');
  }
}

export const readCampaigns = ({ data = [] }: Reply): Campaign[] =>
  data
    .filter(({ checkbox }) => checkbox === 'Y' || isRegistered(checkbox))
    .map((row) => ({
      id: `${row.CAMPAIGNID}:${row.AWARDID}`,
      name: [row.CAMPAIGNNAME, row.AWARDITEM].filter(Boolean).join('-'),
      registered: row.checkbox !== 'Y',
      ...(row.SINGLE === 'Y' && { exclusiveGroup: String(row.CAMPAIGNID) }),
    }));

export function readOutcome({ check, msg = '' }: Reply): Outcome {
  if (check === 'R') throw new CatcherError('session-expired', '與銀行的連線已過期');
  if (check === 'Y' || isRegistered(msg)) return 'registered';
  return /額滿/.test(msg) ? 'full' : 'unconfirmed';
}
