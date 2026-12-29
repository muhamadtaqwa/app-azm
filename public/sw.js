const CACHE_NAME = 'nae-saenghwal-static-v1';
const STATIC_PRECACHE = [
  '/manifest.webmanifest',
  '/favicon.svg',
  '/favicon.ico',
  '/apple-touch-icon.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
];

const OFFLINE_HTML = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#f7f8f2">
  <title>Offline | Nae Saenghwal</title>
  <style>
    body{margin:0;min-height:100svh;display:grid;place-items:center;padding:24px;background:#f7f8f2;color:#233d32;font-family:system-ui,-apple-system,sans-serif;text-align:center}
    main{max-width:340px;background:#fffefa;border:1px solid #e3e8de;border-radius:20px;padding:24px;box-shadow:0 5px 25px rgba(43,73,47,.04)}
    img{width:56px;height:56px;margin-bottom:12px}
    h1{margin:0 0 8px;font-size:18px}
    p{margin:0 0 18px;font-size:14px;line-height:1.5;color:#68796e}
    button{border:0;border-radius:12px;background:#3f6d51;color:#fff;font-size:14px;font-weight:600;padding:10px 18px;cursor:pointer}
  </style>
</head>
<body>
  <main>
    <img src="/icons/icon-192.png" alt="Nae Saenghwal">
    <h1>Sedang Offline</h1>
    <p>Periksa koneksi internetmu, lalu coba muat ulang halaman.</p>
    <button type="button" onclick="location.reload()">Coba Lagi</button>
  </main>
</body>
</html>`;

function isCacheableStatic(url) {
  return (
    url.origin === self.location.origin &&
    (
      url.pathname.startsWith('/build/assets/') ||
      url.pathname.startsWith('/icons/') ||
      STATIC_PRECACHE.includes(url.pathname)
    )
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_PRECACHE)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Jangan pernah menyimpan halaman autentikasi, ekspor CSV, atau respons Inertia/data pribadi.
  if (
    url.pathname.startsWith('/export/') ||
    url.pathname === '/login' ||
    url.pathname === '/logout' ||
    request.headers.get('X-Inertia')
  ) {
    return;
  }

  if (isCacheableStatic(url)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      }),
    );
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(
        () => new Response(OFFLINE_HTML, { status: 503, headers: { 'Content-Type': 'text/html; charset=UTF-8' } }),
      ),
    );
  }
});
