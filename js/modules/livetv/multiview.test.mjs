import assert from "node:assert/strict";
import test from "node:test";
import {
  canJoin,
  channelTile,
  createTray,
  liveCatalogs,
  paneLimit,
  streamTile
} from "./multiviewTray.js";
import { createStrain, multiviewKey, sendable, streamKind } from "./multiviewRules.js";
import { createLivePlayback } from "./livePlayback.js";

const device = (width, height, mouse) => ({
  screen: { width, height },
  matchMedia: () => ({ matches: mouse })
});
const stream = (n) => streamTile({ url: `https://a.test/${n}.m3u8`, name: "HD" }, `Game ${n}`);
const answer = (body, type = "", url = "") => ({
  url,
  headers: new Headers(type ? { "content-type": type } : {}),
  body: new Blob([body]).stream()
});
const kind = (url, response) =>
  streamKind(url, {
    request: async () => {
      if (!response) throw new TypeError("Failed to fetch");
      return response;
    }
  });

test("computers show four streams, tablets two and phones none", () => {
  assert.equal(paneLimit(device(1440, 900, true)), 4);
  assert.equal(paneLimit(device(820, 1180, false)), 2);
  assert.equal(paneLimit(device(390, 844, false)), 0);
  assert.equal(paneLimit(device(844, 390, false)), 0);
});

test("live streams with a web address can join; films and torrents cannot", () => {
  assert.equal(canJoin("tv", { url: "https://a.test/x" }), true);
  assert.equal(canJoin("events", { infoHash: "abc" }), false);
  assert.equal(canJoin("tv", { url: "magnet:?xt=1" }), false);
  assert.equal(canJoin("movie", { url: "https://a.test/x.mp4" }), false);
  assert.equal(canJoin("movie", { url: "https://a.test/x.m3u8?t=1" }), true);
});

test("the tray refuses doubles and extras, and replaces in place", () => {
  const tray = createTray({ limit: () => 2 });
  assert.equal(tray.add(stream(1)), "added");
  assert.equal(tray.add(stream(1)), "already");
  assert.equal(tray.add(stream(2)), "added");
  assert.equal(tray.add(stream(3)), "full");
  assert.equal(tray.add(stream(3), stream(1).id), "added");
  assert.deepEqual(
    tray.list().map((t) => t.title),
    ["Game 3", "Game 2"]
  );
});

test("only one Live TV channel is kept, whichever way the second arrives", () => {
  const tray = createTray({ limit: () => 4 });
  tray.add(channelTile({ id: "a", name: "A" }));
  tray.add(stream(1));
  tray.add(channelTile({ id: "b", name: "B" }));
  assert.deepEqual(
    tray.list().map((t) => t.title),
    ["B", "Game 1"]
  );
  tray.add(channelTile({ id: "c", name: "C" }), stream(1).id);
  assert.deepEqual(
    tray.list().map((t) => t.title),
    ["C"]
  );
});

test("another profile starts with an empty tray", () => {
  let who = "1";
  const tray = createTray({ owner: () => who, limit: () => 4 });
  tray.add(stream(1));
  who = "2";
  assert.deepEqual(tray.list(), []);
});

test("the picker lists live catalogs, not films or ones that need typing", () => {
  const addon = (catalogs) => [
    { id: "x", displayName: "Sample", baseUrl: "https://a.test", catalogs }
  ];
  const names = (catalogs) => liveCatalogs(addon(catalogs)).map((c) => c.catalogName);
  assert.deepEqual(
    names([
      { id: "1", name: "Games", apiType: "events" },
      { id: "2", name: "Popular", apiType: "movie" },
      { id: "3", name: "Live sports", apiType: "movie" },
      { id: "4", name: "Find", apiType: "tv", extra: [{ name: "search", isRequired: true }] },
      {
        id: "5",
        name: "By sport",
        apiType: "tv",
        extra: [{ name: "genre", isRequired: true, options: ["NBA"] }]
      }
    ]),
    ["Games", "Live sports", "By sport"]
  );
});

test("a stream's kind comes from its name, its type or its first bytes", async () => {
  assert.equal(await kind("https://a.test/x.m3u8?token=1"), "hls");
  assert.equal(await kind("https://a.test/x.mpd"), "dash");
  assert.equal(await kind("https://a.test/x.ts"), "other");
  assert.equal(await kind("https://a.test/live", answer("", "application/x-mpegURL")), "hls");
  assert.equal(await kind("https://a.test/live", answer("\n#EXTM3U\n")), "hls");
  assert.equal(await kind("https://a.test/live", answer("", "", "https://b.test/y.m3u8")), "hls");
  assert.equal(await kind("https://a.test/live", answer("ftyp")), "file");
  assert.equal(await kind("https://a.test/live"), "file");
});

test("only headers a page may set are sent", () => {
  assert.deepEqual(sendable({ Referer: "x", "User-Agent": "y", "X-Key": "z", Empty: "" }), {
    "X-Key": "z"
  });
  assert.deepEqual(sendable(null), {});
});

test("three bad rounds pause a stream; one slow source does not", () => {
  const good = { frames: 300, lost: 2, stalled: false };
  const lossy = { frames: 300, lost: 90, stalled: false };
  const waiting = { frames: 0, lost: 0, stalled: true };
  const strain = createStrain();
  const run = (...rounds) => rounds.map((r) => strain.check(r));
  assert.deepEqual(run([lossy, lossy], [lossy, lossy], [lossy, lossy]), [false, false, true]);
  assert.deepEqual(run([lossy, lossy], [good, good], [lossy, lossy], [lossy, lossy]).at(-1), false);
  strain.reset();
  assert.equal(run([good, waiting], [good, waiting], [good, waiting]).at(-1), false);
  assert.equal(run([waiting, waiting], [waiting, waiting], [waiting, waiting]).at(-1), true);
  assert.equal(run([lossy], [lossy], [lossy], [lossy]).at(-1), false);
});

test("keys pick the sound and leave the rest to the page", () => {
  assert.equal(multiviewKey({ key: "2" }), 1);
  assert.equal(multiviewKey({ key: "M" }), "mute");
  assert.equal(multiviewKey({ key: "2", panel: true }), null);
  assert.equal(multiviewKey({ key: "Backspace", panel: true }), "back");
  assert.equal(multiviewKey({ key: "Backspace", typing: true }), null);
  assert.equal(multiviewKey({ key: "f", modified: true }), null);
  assert.equal(multiviewKey({ key: "ArrowLeft" }), null);
});

function fakeVideo() {
  const on = new Map();
  const attributes = new Set();
  return {
    on,
    paused: true,
    duration: 60,
    currentTime: 0,
    readyState: 0,
    seekable: { length: 0 },
    textTracks: [],
    canPlayType: () => "",
    addEventListener: (name, fn) => on.set(name, fn),
    removeEventListener: (name) => on.delete(name),
    hasAttribute: (name) => attributes.has(name),
    removeAttribute: (name) => attributes.delete(name),
    set src(value) {
      this.address = value;
      attributes.add("src");
    },
    load() {},
    pause() {},
    play: async () => {}
  };
}

test("a file plays without hls.js, can be let go and stays at its end", async () => {
  const video = fakeVideo();
  const news = [];
  const player = createLivePlayback({
    video,
    playback: async () => ({ file: "https://a.test/x.mp4" }),
    loadHls: () => assert.fail("hls.js is not needed"),
    replayable: true,
    change: (patch) => news.push(patch)
  });
  player.tune({ id: "x" });
  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(video.address, "https://a.test/x.mp4");
  video.on.get("playing")();
  video.on.get("ended")();
  assert.deepEqual(news.at(-1), { paused: true });
  player.hold();
  assert.equal(video.hasAttribute("src"), false);
  assert.equal(news.at(-1).status, "held");
  player.destroy();
});
