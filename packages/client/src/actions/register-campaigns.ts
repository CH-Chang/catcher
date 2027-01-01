import type { Bank, Campaign } from '@catcher/core';
import { guardRun, patchRun, submitQueued } from '../run-flow';
import { useCatcher } from '../store';
import { browseCampaigns } from './browse-campaigns';

export async function registerCampaigns(bank: Bank, campaigns: Campaign[]) {
  const isNew = !useCatcher.getState().run;
  const opening = isNew ? browseCampaigns(bank) : null;
  patchRun({ queued: new Set(campaigns.map(({ id }) => id)) });
  if (useCatcher.getState().run?.phase === 'browsing') await guardRun(submitQueued);
  await opening;
}
