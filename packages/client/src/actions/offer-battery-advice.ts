import { platform } from '../platform';
import { useCatcher } from '../store';
import { checkBattery, showBattery } from './check-battery';

export async function offerBatteryAdvice() {
  await checkBattery();
  const { battery, reminders } = useCatcher.getState();
  if (!battery || reminders !== 'on') return;
  const isNew = battery.needsAutoStart && !platform().battery?.hasSeenAdvice();
  if (battery.isLimited || isNew) showBattery(battery, true);
}
