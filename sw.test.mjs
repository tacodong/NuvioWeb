import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("app shell precaches the local IMDb badge and Profile logo but not addon or catalog API responses", async () => {
  const source = await readFile(new URL("./sw.js", import.meta.url), "utf8");

  assert.match(source, /assets\/icons\/imdb_logo_2016\.svg/);
  assert.match(source, /assets\/brand\/app_logo_wordmark\.png/);
  assert.match(source, /assets\/brand\/launch_symbol\.png/);
  assert.match(source, /assets\/brand\/splash\.json/);
  assert.match(source, /assets\/libs\/lottie_light\.min\.js/);
  assert.match(source, /if \(url\.origin !== self\.location\.origin\) return;/);
  assert.match(source, /if \(!SHELL_PATHS\.has\(url\.pathname\)\) return;/);
  assert.doesNotMatch(source, /manifest\.json.*cache\.put|catalog.*cache\.put/i);
});

test("app shell precaches every local stylesheet the page loads", async () => {
  const [html, source] = await Promise.all([
    readFile(new URL("./index.html", import.meta.url), "utf8"),
    readFile(new URL("./sw.js", import.meta.url), "utf8")
  ]);
  const stylesheets = [...html.matchAll(/<link\b[^>]*>/gi)]
    .map((match) => match[0])
    .filter((tag) => /\brel=["']stylesheet["']/i.test(tag))
    .map((tag) => /\bhref=["']([^"']+)["']/i.exec(tag)?.[1] || "")
    .filter(Boolean)
    .map((href) => href.replace(/[?#].*$/, ""))
    .filter((href) => !/^(?:[a-z]+:)?\/\//i.test(href));
  assert.ok(stylesheets.length > 0, "index.html should link its local stylesheets");
  for (const href of stylesheets) {
    const entry = `./${href.replace(/^\.\//, "")}`;
    assert.ok(source.includes(`"${entry}"`), `app shell must precache ${entry}`);
  }
});

test("external playback push uses privacy-safe text and notification clicks focus only this worker scope", async () => {
  const source = await readFile(new URL("./sw.js", import.meta.url), "utf8");
  assert.match(source, /self\.addEventListener\("push"/);
  assert.match(source, /Playback updated\. Tap to return to NuvioWeb\./);
  assert.match(source, /Playback completed\. Tap to return to NuvioWeb\./);
  assert.match(source, /data: \{ type: "external-playback-return" \}/);
  assert.match(source, /self\.addEventListener\("notificationclick"/);
  assert.match(
    source,
    /self\.clients\.matchAll\(\{ type: "window", includeUncontrolled: true \}\)/
  );
  assert.match(source, /String\(client\.url \|\| ""\)\.startsWith\(scope\)/);
  assert.match(source, /self\.clients\.openWindow\(scope\)/);
  assert.doesNotMatch(source, /webapp:\/\//);
});

// sw.js is a classic worker script with a build-time placeholder for the locale
// list, so running it means substituting that first -- the same step
// scripts/build.mjs performs -- and standing in for the worker globals it
// closes over. Asserting on the source text would pass on a `reload` written
// anywhere in the file; this fails unless the entries actually carry it.
async function runServiceWorkerInstall() {
  const source = (await readFile(new URL("./sw.js", import.meta.url), "utf8"))
    .replace("__NUVIO_LOCALE_ASSETS__", JSON.stringify(["./res/values/strings.xml"]))
    .replaceAll("__NUVIO_APP_VERSION__", "0.0.0-test");

  const cached = [];
  const listeners = new Map();
  const workerSelf = {
    addEventListener: (type, handler) => listeners.set(type, handler),
    skipWaiting: () => {},
    clients: { claim: () => {} },
    location: { origin: "https://example.test" },
    registration: { scope: "https://example.test/" }
  };
  const cacheStub = {
    addAll: async (requests) => cached.push(...requests),
    put: async () => {},
    match: async () => null
  };
  const cachesStub = { open: async () => cacheStub };
  // Relative entries like "./" resolve against the worker URL in a browser and
  // have no base here, so the request is stood in for rather than constructed.
  class RequestStub {
    constructor(url, init = {}) {
      this.url = String(url);
      this.cache = init.cache;
    }
  }
  // The optional icon font is fetched during install behind its own try/catch.
  const fetchStub = async () => {
    throw new Error("no network in test");
  };

  new Function("self", "caches", "Request", "fetch", source)(
    workerSelf,
    cachesStub,
    RequestStub,
    fetchStub
  );

  const install = listeners.get("install");
  assert.equal(typeof install, "function", "sw.js must register an install handler");
  let pending = null;
  install({
    waitUntil: (promise) => {
      pending = promise;
    }
  });
  await pending;
  return cached;
}

test("a cached app shell file answers Safari's byte-range request with a slice", async () => {
  const source = (await readFile(new URL("./sw.js", import.meta.url), "utf8"))
    .replace("__NUVIO_LOCALE_ASSETS__", JSON.stringify(["./res/values/strings.xml"]))
    .replaceAll("__NUVIO_APP_VERSION__", "0.0.0-test");
  const listeners = new Map();
  const cachedResponse = new Response(new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7]), {
    status: 200,
    headers: { "Content-Type": "image/png" }
  });
  const workerSelf = {
    addEventListener: (type, handler) => listeners.set(type, handler),
    skipWaiting: () => {},
    clients: { claim: () => {} },
    location: { origin: "https://example.test" },
    registration: { scope: "https://example.test/" }
  };
  const cachesStub = {
    match: async () => cachedResponse,
    open: async () => ({ put: async () => {} })
  };
  const fetchStub = async () => {
    throw new Error("a cached range must not reach the network");
  };
  new Function("self", "caches", "Request", "fetch", source)(
    workerSelf,
    cachesStub,
    class RequestStub {},
    fetchStub
  );
  const request = {
    method: "GET",
    url: "https://example.test/assets/brand/launch_symbol.png",
    mode: "cors",
    headers: {
      get: (name) => (name.toLowerCase() === "range" ? "bytes=2-5" : null)
    }
  };
  let pending = null;
  listeners.get("fetch")({
    request,
    respondWith: (promise) => {
      pending = promise;
    }
  });
  const response = await pending;
  assert.equal(response.status, 206);
  assert.equal(response.headers.get("accept-ranges"), "bytes");
  assert.equal(response.headers.get("content-type"), "image/png");
  assert.equal(response.headers.get("content-range"), "bytes 2-5/8");
  assert.deepEqual([...new Uint8Array(await response.arrayBuffer())], [2, 3, 4, 5]);
});

test("the remux runtime is served from its versioned cache offline and cached on a miss", async () => {
  const source = (await readFile(new URL("./sw.js", import.meta.url), "utf8"))
    .replace("__NUVIO_LOCALE_ASSETS__", JSON.stringify([]))
    .replaceAll("__NUVIO_APP_VERSION__", "0.0.0-test");
  const listeners = new Map();
  const workerSelf = {
    addEventListener: (type, handler) => listeners.set(type, handler),
    skipWaiting: () => {},
    clients: { claim: () => {} },
    location: { origin: "https://example.test" },
    registration: { scope: "https://example.test/" }
  };
  const cachedResponse = new Response("cached runtime", { status: 200 });
  const networkResponse = new Response("network runtime", { status: 200 });
  let cachedLookup = cachedResponse;
  let putCalls = 0;
  let fetchCalls = 0;
  const cachesStub = {
    open: async (name) => {
      assert.equal(name, "nuvio-offline-runtime-abc123");
      return {
        match: async () => cachedLookup,
        put: async () => {
          putCalls++;
        }
      };
    },
    match: async () => null
  };
  const fetchStub = async () => {
    fetchCalls++;
    return networkResponse;
  };
  new Function("self", "caches", "Request", "fetch", source)(
    workerSelf,
    cachesStub,
    class RequestStub {},
    fetchStub
  );
  const request = {
    method: "GET",
    url: "https://example.test/assets/libs/remux/abc123/client-runtime.js",
    mode: "cors",
    headers: { get: () => null }
  };
  const respond = async () => {
    let pending = null;
    listeners.get("fetch")({ request, respondWith: (promise) => (pending = promise) });
    return pending;
  };
  assert.equal(await respond(), cachedResponse);
  assert.equal(fetchCalls, 0);
  cachedLookup = null;
  assert.equal(await respond(), networkResponse);
  assert.equal(fetchCalls, 1);
  assert.equal(putCalls, 1);
});

test("every precached app shell entry bypasses the HTTP cache", async () => {
  const cached = await runServiceWorkerInstall();

  // Build assets are served with a seven-day lifetime, so an entry fetched
  // through the HTTP cache fills a brand-new cache with the previous build.
  assert.ok(cached.length > 20, `expected the whole app shell, got ${cached.length} entries`);
  const reusingHttpCache = cached.filter((request) => request.cache !== "reload");
  assert.deepEqual(
    // A raw string entry has no .url, and that is exactly the regression.
    reusingHttpCache.map((request) => String(request?.url ?? request)),
    [],
    "these entries could be answered by a previous build's bytes"
  );
  assert.ok(
    cached.some((request) => request.url === "./app.bundle.js"),
    "the application bundle is the entry this exists to keep current"
  );
});

// The languages, and the difference between a shell file and everything else.
async function startWorker({ fetchStub }) {
  const locales = ["values", "values-de", "values-fr", "values-it", "values-ja", "values-ru"].map(
    (name) => `./res/${name}/strings.xml`
  );
  const source = (await readFile(new URL("./sw.js", import.meta.url), "utf8"))
    .replace("__NUVIO_LOCALE_ASSETS__", JSON.stringify(locales))
    .replaceAll("__NUVIO_APP_VERSION__", "new");
  const listeners = new Map();
  const added = [];
  const puts = [];
  const stores = { "nuvio-app-shell-new": [] };
  const cachesStub = {
    keys: async () => Object.keys(stores),
    match: async () => null,
    open: async (name) => ({
      addAll: async (requests) => added.push(...requests.map((request) => request.url)),
      add: async (request) => added.push(request.url),
      match: async (entry) => (stores[name].includes(entry) ? {} : undefined),
      put: async (request, response) => puts.push([request.url, await response.text()])
    })
  };
  class RequestStub {
    constructor(url) {
      this.url = String(url);
    }
  }
  new Function("self", "caches", "Request", "fetch", source)(
    {
      addEventListener: (type, handler) => listeners.set(type, handler),
      skipWaiting: () => {},
      clients: { claim: () => {} },
      location: { origin: "https://example.test" },
      registration: { scope: "https://example.test/" }
    },
    cachesStub,
    RequestStub,
    fetchStub
  );
  return { listeners, added, puts, locales };
}

const localeEntries = (added) => added.filter((entry) => entry.includes("/res/"));
const failingFetch = async () => {
  throw new Error("no network in test");
};

test("the shell keeps the base language, and another only when the page names it", async () => {
  const { listeners, added } = await startWorker({ fetchStub: failingFetch });
  const run = async (type, event = {}) => {
    let pending;
    listeners.get(type)({ ...event, waitUntil: (promise) => (pending = promise) });
    await pending;
  };
  await run("install");
  assert.deepEqual(localeEntries(added), ["./res/values/strings.xml"]);
  await run("message", { data: { type: "cache-locale", locale: "de" } });
  assert.deepEqual(localeEntries(added).slice(1), ["./res/values-de/strings.xml"]);
  await run("message", { data: { type: "cache-locale", locale: "../../secret" } });
  await run("message", { data: null });
  assert.equal(localeEntries(added).length, 2);
});

test("the page names its language now and again to an updated worker", async () => {
  const { keepLocaleOffline } = await import("./js/i18n/offlineLocale.js");
  const sent = [];
  const listeners = [];
  const worker = {
    ready: Promise.resolve({ active: { postMessage: (message) => sent.push(message.locale) } }),
    addEventListener: (_, handler) => listeners.push(handler)
  };
  keepLocaleOffline("en", worker);
  keepLocaleOffline("de", worker);
  keepLocaleOffline("fr", worker);
  assert.equal(listeners.length, 1);
  await worker.ready;
  await Promise.resolve();
  listeners[0]();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.deepEqual([...new Set(sent)], ["fr"]);
  assert.equal(sent.length, 3);
});

test("a language is kept once used, and an API answer never is", async () => {
  const { listeners, puts } = await startWorker({
    fetchStub: async () => new Response("body", { status: 200 })
  });
  const request = async (path) => {
    let answer;
    const waits = [];
    listeners.get("fetch")({
      request: {
        method: "GET",
        url: `https://example.test${path}`,
        mode: "cors",
        headers: new Headers()
      },
      respondWith: (promise) => (answer = promise),
      waitUntil: (promise) => waits.push(promise)
    });
    const text = answer ? await (await answer).text() : null;
    await Promise.all(waits);
    return text;
  };
  assert.equal(await request("/res/values-de/strings.xml"), "body");
  assert.deepEqual(puts, [["https://example.test/res/values-de/strings.xml", "body"]]);
  assert.equal(await request("/api/livetv/guide?from=1"), null);
  assert.equal(puts.length, 1);
});
