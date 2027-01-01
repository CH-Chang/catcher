import type { Plan } from './plan';
import { nextOpening, nextReminder } from './schedule';

export interface WakeUp {
  planId: string;
  name: string;
  wakeAt: Date;
  opensAt: Date;
}

export const planWakeUps = (plans: Plan[], now: Date): WakeUp[] =>
  plans.flatMap((plan) => {
    const wakeAt = nextReminder(plan, now);
    const opensAt = wakeAt && nextOpening(plan.opening, wakeAt);
    return opensAt ? [{ planId: plan.id, name: plan.name, wakeAt, opensAt }] : [];
  });
