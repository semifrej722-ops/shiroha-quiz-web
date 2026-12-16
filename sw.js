// Shiroha Quiz · 离线缓存（PWA）
// 注意：Service Worker 只在 https 或 localhost 下生效；
// 用 http://192.168.x.x 打开 iPhone 时不会注册，页面照常联网使用。
const CACHE = 'shiroha-v39-1';

const PRECACHE = [
  './index.html',
  './app.js',
  './styles.css',
  './question-bank.js',
  './ios.css',
  './manifest.webmanifest',
  './app-icon.png',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './data/banks-index.json',
  './data/c1-full.json',
  './media/peeking.webp',
  './media/peeking.png',
  './media/splash_v3_portrait.webp',
  './media/splash_mascot.webp',
  './media/home_welcome_avatar.webp',
  './media/import_question_bank_folder.webp',
  './media/quiz_in_progress_study.webp',
  './media/wrong_question_review_clipboard.webp',
  './media/thinking_state_question.webp',
  './media/rest_sleep_pillow.webp',
  './media/loading_waiting_hourglass.webp',
  './media/empty_state_no_question_bank.webp',
  './media/mascot_character_sheet.webp'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // 单个资源失败不影响整体安装
    await Promise.all(PRECACHE.map(async url => {
      try { await cache.add(new Request(url, { cache: 'reload' })); } catch (_) {}
    }));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;      // 站外请求（WebDAV 等）直接放过
  if (url.pathname.includes('/__shiroha/')) return;      // 备份/云同步接口不缓存

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) {
      // 后台悄悄更新，下次打开就是新版
      event.waitUntil((async () => {
        try {
          const res = await fetch(req);
          if (res && res.ok) await cache.put(req, res.clone());
        } catch (_) {}
      })());
      return hit;
    }
    try {
      const res = await fetch(req);
      if (res && res.ok) await cache.put(req, res.clone());
      return res;
    } catch (_) {
      const fallback = await cache.match('./index.html');
      if (fallback) return fallback;
      return new Response('离线且未缓存', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    }
  })());
});
