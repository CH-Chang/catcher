import { filterFor, type Campaign } from '@catcher/core';
import { closeRun } from '../run-flow';
import { useCatcher } from '../store';
import { changeDraft } from './change-draft';

const nameLimit = 80;

export function pickCampaigns(campaigns: Campaign[]) {
  const name = useCatcher.getState().draft?.name || campaigns[0].name.slice(0, nameLimit);
  changeDraft({ name, filter: filterFor(campaigns) });
  closeRun();
}
