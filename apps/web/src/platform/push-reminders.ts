import type { Platform, ReminderState } from '@catcher/client';
import type { Gateway } from '@catcher/core';

const isSupported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

export function showNotification(title: string, body: string) {
  if (!document.hidden || !isSupported || Notification.permission !== 'granted') return;
  void navigator.serviceWorker.getRegistration().then((worker) => worker?.showNotification(title, { body, icon: '/icon.svg' }));
}

const findSubscription = async () => (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();

async function read(): Promise<ReminderState> {
  if (!isSupported) return 'unsupported';
  if (Notification.permission === 'denied') return 'blocked';
  return (await findSubscription()) ? 'on' : 'off';
}

export const createPushReminders = (
  devices: Gateway['devices'],
  readKey: () => Promise<string>,
): Platform['reminders'] => ({
  read,
  async enable() {
    if (!isSupported) return 'unsupported';
    if ((await Notification.requestPermission()) !== 'granted') return read();
    await navigator.serviceWorker.register('/sw.js');
    const { pushManager } = await navigator.serviceWorker.ready;
    const subscription = await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: await readKey() });
    await devices.save(subscription.endpoint);
    return 'on';
  },
  async disable() {
    const subscription = await findSubscription();
    if (subscription) {
      await devices.remove(subscription.endpoint);
      await subscription.unsubscribe();
    }
    return read();
  },
  show: showNotification,
});
