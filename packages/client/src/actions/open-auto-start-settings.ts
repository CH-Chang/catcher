import { track } from '../feedback';
import { platform } from '../platform';
import { showBattery } from './check-battery';
import { closeBatteryAdvice } from './close-battery-advice';

export const openAutoStartSettings = () =>
  track('open-auto-start-settings', async () => {
    const state = await platform().battery?.openSettings();
    if (!state) return;
    showBattery(state, state.isLimited);
    if (!state.isLimited) closeBatteryAdvice();
  });
