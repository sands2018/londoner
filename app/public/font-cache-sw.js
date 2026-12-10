const cacheName = "londoner-chinese-fonts-v1";
const assets = new URL("assets/", self.registration.scope);
const chineseFont = /^noto-(?:sans|serif)-sc-chinese-simplified-\d+-normal-[\w-]+\.woff2?$/;
const fontContentTypes = new Set([
  "font/woff", "font/woff2", "application/font-woff", "application/font-woff2",
  "application/x-font-woff", "application/x-font-woff2", "application/octet-stream",
]);

self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || request.destination !== "font" || request.headers.has("Range")) return;

  const url = new URL(request.url);
  if (url.origin !== assets.origin || url.search || !url.pathname.startsWith(assets.pathname)) return;
  if (!chineseFont.test(url.pathname.slice(assets.pathname.length))) return;

  event.respondWith(loadFont(event));
});

async function loadFont(event) {
  const request = event.request;
  let cache;
  try {
    cache = await caches.open(cacheName);
    const cached = await cache.match(request);
    if (cached) return cached;
  } catch {
    // A blocked or full browser cache should still allow the font to load.
  }

  const response = await fetch(request);
  const mime = response.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase();
  if (cache && response.status === 200 && !response.redirected && fontContentTypes.has(mime)) {
    // Serve the original bytes immediately and finish the cache write in the background.
    event.waitUntil(cache.put(request, response.clone()).catch(() => undefined));
  }
  return response;
}
