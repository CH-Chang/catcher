const readUpcomingNames = async () => {
  const response = await fetch('/api/plans/listUpcoming', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '[]',
    signal: AbortSignal.timeout(5_000),
  });
  return response.ok ? (await response.json()).map(({ name }) => name) : [];
};

const showReminder = async () => {
  const names = await readUpcomingNames().catch(() => []);
  await self.registration.showNotification(names.length ? `${names.join('、')}即將開放` : '活動即將開放登錄', {
    body: '現在完成驗證，時間一到就能登錄。',
    icon: '/icon.svg',
    tag: 'opening',
  });
};

self.addEventListener('push', (event) => event.waitUntil(showReminder()));

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then(([client]) => (client ? client.focus() : self.clients.openWindow('/'))),
  );
});
