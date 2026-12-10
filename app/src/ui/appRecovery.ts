const appBase = new URL(import.meta.env.BASE_URL, location.origin);
const legacyWorkerUrl = new URL("sw.js", appBase).href;

/** Retire HTTP asset caches only; saved games and roulette data are untouched. */
export async function retireLegacyAppCache(): Promise<boolean> {
  const controlled = "serviceWorker" in navigator && navigator.serviceWorker.controller?.scriptURL === legacyWorkerUrl;
  await Promise.allSettled([
    "serviceWorker" in navigator ? navigator.serviceWorker.getRegistrations().then(registrations =>
      Promise.all(registrations.filter(reg => reg.scope === appBase.href &&
        (reg.installing ?? reg.waiting ?? reg.active)?.scriptURL === legacyWorkerUrl).map(reg => reg.unregister()))) : Promise.resolve(),
    "caches" in window ? caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith("londoner-shell-")).map(key => caches.delete(key)))) : Promise.resolve(),
  ]);
  return controlled;
}

export async function registerFontCache() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  try {
    await navigator.serviceWorker.register(new URL("font-cache-sw.js", appBase), { scope: appBase.href });
  } catch {
    // Fonts continue to use the normal browser cache if registration is unavailable.
  }
}

export async function reloadApplication() {
  // A stalled browser storage operation must not disable the recovery button.
  await Promise.race([retireLegacyAppCache(), new Promise(resolve => setTimeout(resolve, 1500))]);
  const host = window.parent === window ? window : window.parent;
  const url = new URL(host.location.href);
  url.hash = location.hash;
  // GitHub Pages caches HTML for ten minutes. A new document URL also resets
  // the browser's failed-module cache without deleting any saved game data.
  url.searchParams.set("_reload", Date.now().toString(36));
  host.location.replace(url.href);
}
