import type { Plan } from '@catcher/core';
import { useCatcher } from '../store';

export const editPlan = (plan?: Plan, bankId?: string) =>
  useCatcher.setState(({ banks }) => ({
    draft: plan ?? {
      bankId: bankId ?? banks[0]?.id ?? '',
      name: '',
      filter: { include: '', exclude: '' },
      opening: { type: 'monthly', days: [1], time: '10:00' },
      remindMinutes: 5,
    },
  }));
