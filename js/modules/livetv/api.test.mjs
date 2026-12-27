// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
import assert from "node:assert/strict";
import test from "node:test";
import { createClient, playbackUrl } from "./api.js";
import { buildRuntimeEnvScript } from "../../../scripts/envProperties.mjs";

const origin = "https://example.org";
const path = "/api/livetv/play/01234567890123456789_-/index.m3u8";

test("only the pilot's root-relative HLS session URL can reach the player", () => {
  assert.equal(playbackUrl(path, origin), origin + path);
  for (const value of [
    null,
    [path],
    origin + path,
    `//example.org${path}`,
    path + "?token=x",
    path + "#x",
    path.replace("play/", "play/../"),
    path.replace("play/", "play/%2f"),
    path.replace("index.m3u8", "r/token"),
    path.replace("play/", "play\\")
  ]) {
    assert.throws(() => playbackUrl(value, origin), /Invalid/);
  }
});

test("catalog and playback use current bearer, cookie scope and encoded groups", async () => {
  const calls = [];
  const { signal } = new AbortController();
  let token = "first";
  const client = createClient(() => token, signal, {
    origin,
    request: async (url, opts) => {
      calls.push({ url, ...opts });
      return Response.json(opts.method === "GET" ? [] : { url: path });
    }
  });
  assert.deepEqual(await client.sources(), []);
  await client.groups();
  await client.channels("foo&x=2");
  token = "next";
  assert.equal(await client.playback("channel"), origin + path);
  assert.deepEqual(
    calls.map((c) => c.url),
    ["sources", "groups", "channels?groupId=foo%26x%3D2", "playback"].map((s) => `/api/livetv/${s}`)
  );
  for (const call of calls) {
    assert.equal(call.credentials, "same-origin");
    assert.equal(call.mode, "same-origin");
    assert.equal(call.redirect, "error");
    assert.equal(call.signal, signal);
  }
  assert.equal(calls[0].headers.Authorization, "Bearer first");
  assert.equal(calls[3].headers.Authorization, "Bearer next");
  assert.equal(calls[3].method, "POST");
  assert.equal(calls[3].headers["Content-Type"], "application/json");
  assert.deepEqual(JSON.parse(calls[3].body), { channelId: "channel", mode: "live" });
});

test("no unauthenticated request or server error body disclosure", async () => {
  const request = async () => new Response("private", { status: 403 });
  await assert.rejects(createClient(() => null, null, { origin, request }).sources(), /Sign in/);
  await assert.rejects(
    createClient(() => "valid", null, { origin, request }).sources(),
    /not enabled/
  );
});

test("runtime configuration opts in explicitly", async () => {
  assert.match(
    buildRuntimeEnvScript({ NUVIO_LIVETV_ENABLED: "true" }),
    /NUVIO_LIVETV_ENABLED.*true/
  );
  assert.equal((await import("./entry.js?default")).liveTvEnabled, false);
  globalThis.__NUVIO_ENV__ = { NUVIO_LIVETV_ENABLED: "true" };
  try {
    assert.equal((await import("./entry.js?enabled")).liveTvEnabled, true);
  } finally {
    delete globalThis.__NUVIO_ENV__;
  }
});

test("the shell lazy-loads the separate module without precaching it", async () => {
  const { readFile } = await import("node:fs/promises");
  const read = (name) =>
    readFile(new URL(`../../../.cache/test-dist/${name}`, import.meta.url), "utf8");
  const shell = await read("app.bundle.js");
  assert.ok(shell.includes('import("/livetv.bundle.js")'));
  assert.ok(!shell.includes("/api/livetv/"));
  const lazy = await read("livetv.bundle.js");
  for (const marker of ["/api/livetv/", "sports/context", "Where to watch", "nuvioEmail"]) {
    assert.ok(lazy.includes(marker));
    assert.ok(!shell.includes(marker));
  }
  assert.ok(!(await read("sw.js")).includes("livetv.bundle.js"));
  assert.match(await read("nuvio.env.js"), /"NUVIO_LIVETV_ENABLED": "true"/);
});
