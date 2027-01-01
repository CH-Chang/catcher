import { track } from '../feedback';
import { platform } from '../platform';
import { useCatcher } from '../store';

export const toggleReminders = () =>
  track('toggle-reminders', async () => {
    const { reminders } = platform();
    const isOn = useCatcher.getState().reminders === 'on';
    useCatcher.setState({ reminders: await (isOn ? reminders.disable() : reminders.enable()) });
  });
