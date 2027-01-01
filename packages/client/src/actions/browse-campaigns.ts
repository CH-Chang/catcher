import type { Bank } from '@catcher/core';
import { startRun } from './start-run';

export const browseCampaigns = (bank: Bank) =>
  startRun(
    {
      id: 'direct',
      bankId: bank.id,
      name: bank.name,
      filter: { include: '', exclude: '' },
      opening: { type: 'always' },
      remindMinutes: 5,
    },
    'browse',
  );
