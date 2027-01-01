import type { Plan } from '@catcher/core';
import { showToast, track } from '../feedback';
import { platform } from '../platform';
import { useCatcher } from '../store';

export const markRegistered = ({ id, bankId, name }: Plan) =>
  track(`mark-registered:${id}`, async () => {
    const added = await platform().gateway.records.add([
      { planId: id, bankId, campaignName: name, outcome: 'registered' },
    ]);
    useCatcher.setState(({ records }) => ({ records: [...added, ...records] }));
    showToast('success', '已記錄這次登錄');
  });
