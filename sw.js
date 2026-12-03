// 跑車，順起來 — service worker
// 更新網頁內容時，把版本號加 1，司機下次開啟就會拿到新版。
const VERSION = 'paoche-v31';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
  './milktea/', './milktea/manifest.webmanifest', './milktea/icons/icon-192.png', './milktea/icons/apple-touch-icon.png',
  './warm/', './warm/manifest.webmanifest', './warm/icons/icon-192.png', './warm/icons/apple-touch-icon.png',
  './orange/', './orange/manifest.webmanifest', './orange/icons/icon-192.png', './orange/icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;            // 自動服務的 POST 一律走網路
  const url = new URL(req.url);

  // 網頁本身：先用網路拿最新版，沒網路時用快取
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(VERSION).then(c => c.put(req, copy));   // 橘色版、奶茶版各自快取
        return res;
      }).catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match('./index.html')))
    );
    return;
  }

  // 同網站的圖示等檔案、Google 字型：快取優先
  if (url.origin === location.origin || url.host === 'fonts.googleapis.com' || url.host === 'fonts.gstatic.com') {
    e.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(res => {
        if (res.ok || res.type === 'opaque') {
          const copy = res.clone();
          caches.open(VERSION).then(c => c.put(req, copy));
        }
        return res;
      }))
    );
  }
  // 其他（例如手機辨識用的資料）交給瀏覽器自己處理
});
