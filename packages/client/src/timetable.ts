import { planProgress, type Bank, type Plan, type PlanProgress, type RegistrationRecord } from '@catcher/core';

export interface TimetableRow extends PlanProgress {
  plan: Plan;
  bank: Bank;
}

const order = { open: 0, waiting: 1, done: 2 };

export const createTimetable = (plans: Plan[], banks: Bank[], records: RegistrationRecord[], now: Date): TimetableRow[] =>
  plans
    .flatMap((plan) => {
      const bank = banks.find(({ id }) => id === plan.bankId);
      return bank ? [{ plan, bank, ...planProgress(plan, records, now) }] : [];
    })
    .sort(
      (a, b) =>
        order[a.status] - order[b.status] ||
        (a.opensAt?.getTime() ?? Infinity) - (b.opensAt?.getTime() ?? Infinity) ||
        0,
    );
