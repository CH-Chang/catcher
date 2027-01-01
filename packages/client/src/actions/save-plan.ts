import type { PlanInput } from '@catcher/core';
import { showToast, track } from '../feedback';
import { platform } from '../platform';
import { useCatcher } from '../store';

export const savePlan = (input: PlanInput) =>
  track('save-plan', async () => {
    const saved = await platform().gateway.plans.save(input);
    useCatcher.setState(({ plans }) => ({
      draft: null,
      plans: input.id ? plans.map((plan) => (plan.id === saved.id ? saved : plan)) : [...plans, saved],
    }));
    showToast('success', input.id ? '活動已更新' : '活動已加入時刻表');
  });
