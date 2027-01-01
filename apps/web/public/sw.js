self.addEventListener('push', (event) => {
  event.waitUntil(
    self.registration.showNotification('活動即將開放登錄', {
      body: '先輸入驗證碼，時間一到就會送出。',
      icon: '/icon.svg',
      tag: 'opening',
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then(([client]) => (client ? client.focus() : self.clients.openWindow('/'))),
  );
});
