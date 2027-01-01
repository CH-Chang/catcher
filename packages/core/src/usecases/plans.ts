import { CatcherError } from '../domain/errors';
import { validatePlan } from '../domain/plan';
import { isOpeningSoon, nextReminder } from '../domain/schedule';
import type { Gateway } from '../gateway';
import type { Dependencies } from './dependencies';

export const createPlans = ({ repositories, banks, createId, now }: Dependencies, userId: string): Gateway['plans'] => ({
  list: () => repositories.plans.list(userId),
  listUpcoming: async () => (await repositories.plans.list(userId)).filter((plan) => isOpeningSoon(plan, now())),
  async save(input) {
    if (!banks.some(({ id }) => id === input.bankId)) throw new CatcherError('invalid', '請選擇銀行');
    const plan = { ...validatePlan(input), id: input.id ?? createId() };
    await repositories.plans.save(userId, plan, nextReminder(plan, now()));
    return plan;
  },
  remove: (planId) => repositories.plans.remove(userId, planId),
});
