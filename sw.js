/**
 * Service worker : fonctionnement hors ligne.
 * - À l'installation : met en cache l'app, le catalogue et toutes les images produits.
 * - Ensuite : réponses depuis le cache, mise à jour en arrière-plan.
 * Après une modification du code, augmentez VERSION pour forcer la mise à jour.
 */
const VERSION = 'v3';
const CACHE = 'douja-scan-' + VERSION;

const SHELL = [
  './', 'index.html', 'labels.html', 'manifest.json', 'css/style.css',
  'js/config.js', 'js/i18n.js', 'js/money.js', 'js/products.js', 'js/cart.js',
  'js/total-barcode.js', 'js/scanner.js', 'js/receipt.js', 'js/app.js', 'js/labels.js',
  'vendor/html5-qrcode.min.js', 'vendor/JsBarcode.all.min.js',
  'img/logo.png', 'icons/icon-192.png', 'icons/apple-touch-icon.png',
  'fonts/fraunces-latin-600-normal.woff2', 'fonts/fraunces-latin-700-normal.woff2',
  'fonts/nunito-latin-400-normal.woff2', 'fonts/nunito-latin-600-normal.woff2',
  'fonts/nunito-latin-800-normal.woff2', 'fonts/el-messiri-arabic-400-normal.woff2',
  'fonts/el-messiri-arabic-600-normal.woff2', 'fonts/el-messiri-arabic-700-normal.woff2',
  'products/products.json', 'products/prices-new.json', 'products/prices-old.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(SHELL);
    // Images produits : listées dans le catalogue.
    try {
      const res = await cache.match('products/products.json');
      const data = await res.json();
      const imgs = data.products.filter((p) => p.image).map((p) => 'products/' + p.image);
      await Promise.allSettled(imgs.map((u) => cache.add(u)));
    } catch (e) { /* les images seront mises en cache à la demande */ }
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => /^(douja|biscuit)-scan-/.test(k) && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

/** Cache d'abord, puis réseau ; le catalogue est rafraîchi en arrière-plan. */
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(req, { ignoreSearch: true });
    const network = fetch(req).then((res) => {
      if (res.ok) cache.put(req, res.clone());
      return res;
    }).catch(() => null);
    if (cached) {
      if (/products\/(products|prices-(new|old))\.json$/.test(req.url)) event.waitUntil(network);
      return cached;
    }
    const res = await network;
    return res || (req.mode === 'navigate' ? cache.match('index.html') : Response.error());
  })());
});
