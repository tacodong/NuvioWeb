// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
// Channel logos are served behind the bearer API. They are fetched with the client, kept as
// object URLs for the life of the screen, at most a few at a time.
const LIMIT = 6;
const cache = new Map();
const waiting = [];
let client = null;
let running = 0;

export function setLogoClient(api) {
  client = api;
}

function pump() {
  while (running < LIMIT && waiting.length) {
    const { path, resolve } = waiting.shift();
    running++;
    Promise.resolve()
      .then(() => client.logo(path))
      .then((blob) => (blob?.size && client ? URL.createObjectURL(blob) : null))
      .catch(() => null)
      .then((url) => {
        running--;
        if (cache.has(path)) cache.get(path).url = url;
        else if (url) URL.revokeObjectURL(url);
        resolve(url);
        pump();
      });
  }
}

/** Cached object URL, `null` for a logo that failed, `undefined` when not loaded yet. */
export const cachedLogo = (path) => cache.get(path)?.url;

export function loadLogo(path) {
  if (!client) return Promise.resolve(null);
  let entry = cache.get(path);
  if (!entry) {
    entry = { url: undefined };
    entry.promise = new Promise((resolve) => waiting.push({ path, resolve }));
    cache.set(path, entry);
    pump();
  }
  return entry.promise;
}

export function releaseLogos() {
  client = null;
  waiting.length = 0;
  for (const { url } of cache.values()) if (url) URL.revokeObjectURL(url);
  cache.clear();
}
