// public/sw.js
// Service Worker designed specifically to clear legacy caches and trigger an immediate app refresh
// for all existing visitors on Android and iPhone devices without storing any offline cache.

self.addEventListener('install', (event) => {
  // Activate immediately without waiting for existing open tabs to close
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => {
        const hadLegacyCaches = keys.length > 0;
        return Promise.all(
          keys.map((key) => {
            return caches.delete(key);
          })
        ).then(() => hadLegacyCaches);
      })
      // 2. Take immediate control of all client windows
      .then((hadLegacyCaches) => {
        return self.clients.claim().then(() => hadLegacyCaches);
      })
      // 3. Instruct open client windows to refresh only if legacy caches were wiped
      .then((hadLegacyCaches) => {
        if (!hadLegacyCaches) return;
        return self.clients.matchAll({type: 'window', includeUncontrolled: true}).then((clients) => {
          for (const client of clients) {
            try {
              if ('navigate' in client && client.url) {
                client.navigate(client.url);
              } else if ('postMessage' in client) {
                client.postMessage({type: 'RELOAD_PAGE'});
              }
            } catch (_) {
              try {
                client.postMessage({type: 'RELOAD_PAGE'});
              } catch (__) {}
            }
          }
        });
      })
  );
});

// Do not store any cache; allow all requests to hit the network directly
self.addEventListener('fetch', () => {
  return;
});
