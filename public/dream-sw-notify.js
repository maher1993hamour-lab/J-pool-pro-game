// Custom Service Worker extension for JuzoorPlay Dream Daily Reminders
// Handles notification clicks and direct notification display requests (0 server cost)

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl =
    (event.notification.data && event.notification.data.url) || '/dreams';

  event.waitUntil(
    self.clients
      .matchAll({type: 'window', includeUncontrolled: true})
      .then((clientList) => {
        for (const client of clientList) {
          if ('focus' in client) {
            client.postMessage({type: 'NAVIGATE_DREAM_STUDIO'});
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
        return undefined;
      })
  );
});

self.addEventListener('message', (event) => {
  const payload = event.data;
  if (!payload || payload.type !== 'SHOW_DREAM_NOTIFICATION') return;

  const title = payload.title || 'JuzoorPlay · تذكير الحلم اليومي';
  const options = {
    body: payload.body || 'لا تنسَ تسجيل إنجاز اليوم لحلمك!',
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: payload.tag || 'juzoor-dream-daily-reminder',
    renotify: true,
    vibrate: [120, 60, 120],
    data: {url: '/dreams'},
  };

  event.waitUntil(self.registration.showNotification(title, options));
});
