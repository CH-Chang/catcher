import { LocalNotifications } from '@capacitor/local-notifications';
import { startRemindedRun, type Platform, type ReminderState, type Scheduler } from '@catcher/client';
import { sleep } from '@catcher/core';

const enabledKey = 'catcher:reminders';
const resultId = 1_000_000;

async function read(): Promise<ReminderState> {
  const { display } = await LocalNotifications.checkPermissions();
  if (display === 'denied') return 'blocked';
  return display === 'granted' && localStorage.getItem(enabledKey) ? 'on' : 'off';
}

const isExactAllowed = async () => (await LocalNotifications.checkExactNotificationSetting()).exact_alarm === 'granted';

export const localReminders: Platform['reminders'] = {
  read,
  async enable() {
    if ((await LocalNotifications.requestPermissions()).display === 'granted') {
      localStorage.setItem(enabledKey, 'true');
      if (!(await isExactAllowed())) await LocalNotifications.changeExactNotificationSetting();
    }
    return read();
  },
  async disable() {
    localStorage.removeItem(enabledKey);
    return read();
  },
  show(title, body) {
    if (document.hidden) void LocalNotifications.schedule({ notifications: [{ id: resultId, title, body, isExactNotification: false }] });
  },
};

export const reminderScheduler: Scheduler = {
  async sync(wakeUps) {
    const { notifications } = await LocalNotifications.getPending();
    if (notifications.length) await LocalNotifications.cancel({ notifications });
    if (!wakeUps.length || (await read()) !== 'on') return;
    const isExactNotification = await isExactAllowed();
    await LocalNotifications.schedule({
      notifications: wakeUps.map(({ planId, name, wakeAt }, index) => ({
        id: index + 1,
        title: `${name}即將開放`,
        body: '現在完成驗證，時間一到就能登錄。',
        schedule: { at: wakeAt, allowWhileIdle: true },
        extra: { planId },
        isExactNotification,
      })),
    });
  },
  sleep,
  askCode: async () => null,
};

export const followReminders = () =>
  LocalNotifications.addListener('localNotificationActionPerformed', ({ notification: { extra } }) => {
    if (extra?.planId) startRemindedRun(extra.planId);
  });
