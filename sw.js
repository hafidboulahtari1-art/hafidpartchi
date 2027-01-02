const CACHE_NAME = 'hafidpartchi-v9';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './logo.png',
  './Hafidpartchi_logo.svg'
];

// تثبيت الـ Service Worker وتخزين الملفات الأساسية مع التفعيل الفوري
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS).catch(() => {
        // تجاهل أي خطأ في حال كان أحد الملفات الاختيارية غير موجود
      });
    })
  );
});

// تفعيل النسخة الجديدة وحذف أي كاش قديم تلقائياً
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

// استراتيجية الشبكة أولاً (Network-First) لضمان وصول آخر تحديث من GitHub فوراً
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = event.request.url;
  // تجاهل طلبات PeerJS أو الروابط الخارجية غير الضرورية للكاش
  if (url.includes('peerjs') || url.includes('unpkg.com')) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        // في حال انقطاع الإنترنت، استخدم النسخة المحفوظة في الكاش
        return caches.match(event.request).then((cachedResponse) => {
          return cachedResponse || caches.match('./index.html');
        });
      })
  );
});
