import type { Plan } from './plan';
import { nextOpening } from './schedule';

export interface WakeUp {
  planId: string;
  name: string;
  wakeAt: Date;
  opensAt: Date;
}

export const planWakeUps = (plans: Plan[], now: Date): WakeUp[] =>
  plans.flatMap(({ id, name, opening, remindMinutes }) => {
    const opensAt = nextOpening(opening, now);
    return opensAt ? [{ planId: id, name, wakeAt: new Date(opensAt.getTime() - remindMinutes * 60_000), opensAt }] : [];
  });
