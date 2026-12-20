// Service worker ZGADOO: zapamiętuje pliki aplikacji, żeby działała też bez internetu.
// Strona (HTML): zawsze najpierw świeża wersja z sieci (z pominięciem pamięci przeglądarki),
// a bez internetu wersja zapamiętana.
// Pozostałe pliki (JS z hashem w nazwie, czcionki, ikony): najpierw pamięć, bo przy zmianie dostają nową nazwę.
// 20261220105158-e3fd6f5 podmienia scripts/build-pwa.sh: każda wersja ma inny plik sw.js i własną pamięć,
// więc telefon od razu instaluje nowy service worker i kasuje stare pliki.
const BUILD = '20261220105158-e3fd6f5';
const CACHE = 'zgadoo-' + BUILD;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll([
        new Request('./', { cache: 'no-store' }),
        new Request('manifest.webmanifest', { cache: 'no-store' }),
        'icons/apple-touch-icon.png',
      ]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const path = new URL(req.url).pathname;
  // Plik z numerem wersji: zawsze tylko z sieci (strona sprawdza nim, czy jest coś nowego).
  if (path.endsWith('/version.json')) return;
  if (req.mode === 'navigate') {
    // cache: 'no-store' – GitHub Pages każe przeglądarce trzymać stronę 10 minut;
    // bez tego telefon dostawał starą stronę mimo internetu.
    event.respondWith(
      fetch(req.url, { cache: 'no-store', credentials: 'same-origin' })
        .then((res) => {
          if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('./', copy)); }
          return res;
        })
        .catch(() => caches.match('./')),
    );
    return;
  }
  event.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    })),
  );
});
