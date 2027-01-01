import { registerPlugin } from '@capacitor/core';
import type { Battery, BatteryState } from '@catcher/client';

const battery = registerPlugin<Record<'read' | 'relax' | 'openSettings', () => Promise<BatteryState>>>('Battery');
const adviceKey = 'catcher:battery-advice';

export const nativeBattery: Battery = {
  read: () => battery.read(),
  relax: () => battery.relax(),
  openSettings: () => battery.openSettings(),
  hasSeenAdvice: () => localStorage.getItem(adviceKey) !== null,
  rememberAdvice: () => localStorage.setItem(adviceKey, 'seen'),
};
