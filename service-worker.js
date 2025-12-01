// 简单离线缓存版本
const CACHE_NAME = 'body-track-pwa-v1';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest'
  // 如果你有单独的 js / css 文件，也可以在这里加进来
];

// 安装：预缓存核心资源
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(CORE_ASSETS);
    })
  );
  self.skipWaiting();
});

// 激活：清理旧缓存
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

// 请求拦截：优先用缓存，没缓存再走网络
self.addEventListener('fetch', event => {
  const req = event.request;

  // 只处理 GET 请求
  if (req.method !== 'GET') return;

  event.respondWith(
    caches.match(req).then(cachedRes => {
      if (cachedRes) {
        return cachedRes;
      }

      return fetch(req)
        .then(networkRes => {
          // 只缓存同源的请求
          if (
            networkRes &&
            networkRes.status === 200 &&
            networkRes.type === 'basic'
          ) {
            const resClone = networkRes.clone();
            caches.open(CACHE_NAME).then(cache => {
              cache.put(req, resClone);
            });
          }
          return networkRes;
        })
        .catch(() => {
          // 离线又没缓存，这里可以做个兜底，比如返回 index.html
          if (req.mode === 'navigate') {
            return caches.match('./index.html');
          }
        });
    })
  );
});
