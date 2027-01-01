import { track } from '../feedback';
import { platform } from '../platform';
import { useCatcher } from '../store';
import { offerBatteryAdvice } from './offer-battery-advice';
import { syncSchedule } from './sync-schedule';

export const toggleReminders = () =>
  track('toggle-reminders', async () => {
    const { reminders } = platform();
    const isOn = useCatcher.getState().reminders === 'on';
    useCatcher.setState({ reminders: await (isOn ? reminders.disable() : reminders.enable()) });
    await syncSchedule(useCatcher.getState().plans);
    void offerBatteryAdvice();
  });
