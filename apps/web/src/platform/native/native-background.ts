import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { checkBattery, offerUpdate, refreshRecords, startRemindedRun, type Platform, type ReminderState, type Scheduler } from '@catcher/client';
import { sleep, type WakeUp } from '@catcher/core';

interface Background {
  read(): Promise<{ state: ReminderState }>;
  enable(): Promise<{ state: ReminderState }>;
  disable(): Promise<{ state: ReminderState }>;
  sync(request: { wakeUps: ReturnType<typeof toNativeWakeUps> }): Promise<void>;
  show(notice: { title: string; body: string }): Promise<void>;
  addListener(name: 'open', listener: (event: { planId: string }) => void): Promise<PluginListenerHandle>;
}

const background = registerPlugin<Background>('Background');

export const toNativeWakeUps = (wakeUps: WakeUp[]) =>
  wakeUps.map((wakeUp) => ({ ...wakeUp, wakeAt: wakeUp.wakeAt.getTime(), opensAt: wakeUp.opensAt.getTime() }));

export const nativeReminders: Platform['reminders'] = {
  read: async () => (await background.read()).state,
  enable: async () => (await background.enable()).state,
  disable: async () => (await background.disable()).state,
  show(title, body) {
    if (document.hidden) void background.show({ title, body });
  },
};

export const nativeScheduler: Scheduler = {
  sync: (wakeUps) => background.sync({ wakeUps: toNativeWakeUps(wakeUps) }),
  sleep,
  askCode: async () => null,
};

export function followNotices() {
  void background.addListener('open', ({ planId }) => startRemindedRun(planId));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    void refreshRecords();
    void offerUpdate();
    void checkBattery();
  });
}
