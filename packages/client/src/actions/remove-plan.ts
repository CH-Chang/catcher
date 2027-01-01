import { showToast, track } from '../feedback';
import { platform } from '../platform';
import { useCatcher } from '../store';

export const removePlan = (planId: string) =>
  track(`remove-plan:${planId}`, async () => {
    await platform().gateway.plans.remove(planId);
    useCatcher.setState(({ plans }) => ({ plans: plans.filter(({ id }) => id !== planId) }));
    showToast('success', '活動已刪除');
  });
