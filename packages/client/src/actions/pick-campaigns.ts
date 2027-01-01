import { filterFor, openingAt, type Campaign } from '@catcher/core';
import { closeRun } from '../run-flow';
import { useCatcher } from '../store';
import { changeDraft } from './change-draft';
import { editPlan } from './edit-plan';

const nameLimit = 80;

export function pickCampaigns(bankId: string, campaigns: Campaign[]) {
  if (!useCatcher.getState().draft) editPlan(undefined, bankId);
  const name = useCatcher.getState().draft?.name || campaigns[0].name.slice(0, nameLimit);
  const { opensAt } = campaigns[0];
  changeDraft({ name, filter: filterFor(campaigns), ...(opensAt && { opening: openingAt(opensAt) }) });
  closeRun();
}
