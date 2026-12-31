// שומר את קבצי המערכת על המכשיר, כדי שתיפתח גם בלי קליטה ותותקן למסך הבית.
// הנתונים עצמם נשמרים במערכת על המכשיר, לא כאן.
// ניווט: קודם מהרשת (כדי שעדכונים יגיעו מיד), ובלי רשת מהמטמון.
// שאר הקבצים: מהמטמון מיד, ועדכון ברקע אם יש רשת.
const CACHE = 'yesh-offline-v2';
const SHELL = [
  './',
  'index.html',
  'manifest.json',
  'icon-180.png',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;

  if (e.request.mode === 'navigate') {
    // ניווט קודם מהרשת, נפילה למטמון בלי רשת
    e.respondWith(fetch(e.request).then(res => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put('index.html', copy));
      }
      return res;
    }).catch(() => caches.match('index.html').then(hit => hit || caches.match('./'))));
    return;
  }

  // שאר הקבצים: מהמטמון מיד, עדכון ברקע
  e.respondWith(caches.match(e.request).then(hit => {
    const net = fetch(e.request).then(res => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
      }
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
