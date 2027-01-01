import { filterFor, openingAt, type Campaign } from '@catcher/core';
import { closeRun } from '../run-flow';
import { useCatcher } from '../store';
import { changeDraft } from './change-draft';
import { editPlan } from './edit-plan';

const nameLimit = 80;

export function pickCampaigns(bankId: string, campaigns: Campaign[], pattern = '') {
  if (!useCatcher.getState().draft) editPlan(undefined, bankId);
  const [first] = campaigns;
  const name = useCatcher.getState().draft?.name || (first?.name ?? (pattern || '全部活動')).slice(0, nameLimit);
  const filter = first ? filterFor(campaigns) : { include: pattern, exclude: '' };
  changeDraft({ name, filter, ...(first?.opensAt && { opening: openingAt(first.opensAt) }) });
  closeRun();
}
