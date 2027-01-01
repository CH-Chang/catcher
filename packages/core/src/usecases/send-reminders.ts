import { nextReminder } from '../domain/schedule';
import type { Repositories } from '../ports/repositories';

export type PushResult = 'sent' | 'gone' | 'failed';

export async function sendReminders(
  { plans, devices }: Repositories,
  push: (endpoint: string) => Promise<PushResult>,
  now: Date,
) {
  const due = await plans.listDue(now);
  await Promise.all(due.map(({ userId, plan }) => plans.save(userId, plan, nextReminder(plan, now))));
  const userIds = [...new Set(due.map(({ userId }) => userId))];
  const endpoints = (await Promise.all(userIds.map((userId) => devices.list(userId)))).flat();
  await Promise.all(
    endpoints.map(async (endpoint) => {
      if ((await push(endpoint)) === 'gone') await devices.remove(endpoint);
    }),
  );
}
