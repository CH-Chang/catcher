import { runPlan, toCatcherError, type WakeUp } from '@catcher/core';
import { currentTime } from '../clock';
import { platform } from '../platform';
import { recordSubmissions } from '../record-submissions';
import { refreshClock } from './refresh-clock';
import { syncSchedule } from './sync-schedule';

export async function runScheduledPlan({ planId, opensAt }: Pick<WakeUp, 'planId' | 'opensAt'>, signal?: AbortSignal) {
  const { gateway, vault, reminders, scheduler, prepareCodeReader, readCode } = platform();
  if (!scheduler) throw new Error('The platform has no scheduler');
  const [plans, banks, identity] = await Promise.all([gateway.plans.list(), gateway.banks.list(), vault.read()]);
  const plan = plans.find(({ id }) => id === planId);
  const bank = banks.find(({ id }) => id === plan?.bankId);
  if (!plan || !bank) return syncSchedule(plans);
  const askUser = (message: string) => reminders.show(`${plan.name}需要你處理`, message, planId);
  try {
    if (!bank.assisted) return reminders.show(`${plan.name}即將開放`, '請到銀行的官方頁面登錄。', planId);
    if (!identity) return askUser('請先填寫登錄資料');
    void prepareCodeReader?.().catch(() => undefined);
    await refreshClock();
    const { status, submissions } = await runPlan(plan, opensAt, {
      registration: gateway.registration,
      identity,
      codePerCampaign: bank.codePerCampaign,
      now: currentTime,
      sleep: scheduler.sleep,
      readCode,
      askCode: (challenge, campaign) => scheduler.askCode({ plan, challenge, campaign, signal }),
      signal,
    });
    await recordSubmissions(plan, submissions);
    if (signal?.aborted) return;
    const isRegistered = submissions.every(({ outcome }) => outcome === 'registered');
    if (status === 'done' && isRegistered) reminders.show('登錄完成', plan.name, planId);
    else askUser(status === 'done' ? '部分活動沒有登錄成功' : '請開啟 Catcher 完成登錄');
  } catch (error) {
    if (!signal?.aborted) askUser(toCatcherError(error).message);
  } finally {
    await syncSchedule(plans);
  }
}
