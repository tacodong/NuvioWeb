// Ask the service worker to keep the language in use, so the app still speaks
// it with no network. The worker cannot see this for itself: on a first visit
// the language is read before the worker controls the page.

const DEFAULT_LOCALE = "en";
let current = "";
const watched = new WeakSet();

async function send(serviceWorker) {
  const registration = await serviceWorker.ready;
  registration.active?.postMessage({ type: "cache-locale", locale: current });
}

export function keepLocaleOffline(locale, serviceWorker = globalThis.navigator?.serviceWorker) {
  current = String(locale || "");
  if (!serviceWorker?.ready || !current || current === DEFAULT_LOCALE) return;
  if (!watched.has(serviceWorker)) {
    watched.add(serviceWorker);
    // An updated worker starts with an empty cache.
    serviceWorker.addEventListener?.("controllerchange", () => {
      if (current !== DEFAULT_LOCALE) void send(serviceWorker);
    });
  }
  void send(serviceWorker);
}
