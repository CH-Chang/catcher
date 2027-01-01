import { planWakeUps, type Plan } from '@catcher/core';
import { currentTime } from '../clock';
import { showToast } from '../feedback';
import { platform } from '../platform';

export async function syncSchedule(plans: Plan[]) {
  try {
    await platform().scheduler?.sync(planWakeUps(plans, new Date(currentTime())));
  } catch {
    showToast('error', '手機沒有排好背景登錄，請重新開啟 Catcher');
  }
}
