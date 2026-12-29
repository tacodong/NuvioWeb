import assert from "node:assert/strict";
import test from "node:test";
import { addDigit, byNumber, liveKey, qualityTag, zapTarget } from "./liveKeys.js";
import { createLivePlayback, playsNatively } from "./livePlayback.js";

const rows = [
  { id: "a", number: "5" },
  { id: "b", number: "12" },
  { id: "c", number: null }
];
const tick = (ms = 5) => new Promise((resolve) => setTimeout(resolve, ms));

test("channel up and down wrap, and a list of one has nowhere to go", () => {
  assert.equal(zapTarget(rows, "a", 1).id, "b");
  assert.equal(zapTarget(rows, "c", 1).id, "a");
  assert.equal(zapTarget(rows, "a", -1).id, "c");
  assert.equal(zapTarget(rows, "elsewhere", 1).id, "a");
  assert.equal(zapTarget(rows.slice(0, 1), "a", 1), null);
  assert.equal(zapTarget([], "a", 1), null);
});

test("typed numbers stop at five digits and ignore leading zeros", () => {
  assert.equal(addDigit("12345", "6"), "12345");
  assert.equal(byNumber(rows, "012").id, "b");
  assert.equal(byNumber(rows, "1"), null);
  assert.equal(byNumber([{ id: "c", number: null }], "0"), null);
});

test("quality follows the picture's height", () => {
  assert.equal(qualityTag(0), "");
  assert.equal(qualityTag(1080, 59.94), "FHD · 60 FPS");
  assert.equal(qualityTag(720), "HD");
  assert.equal(qualityTag(2160), "4K");
});

test("keys over live video", () => {
  const key = (k, state) => liveKey({ key: k, ...state });
  assert.equal(key("ArrowUp"), "next");
  assert.equal(key("ArrowDown"), "previous");
  // Channel keys still work after a bar button was used.
  assert.equal(key("ArrowDown", { button: true }), "previous");
  assert.equal(key("ArrowUp", { repeat: true }), "ignore");
  assert.equal(key("Backspace"), "last");
  assert.equal(key("Escape"), "close");
  assert.equal(key("Escape", { panel: true }), "closePanel");
  assert.equal(key("Escape", { digits: "1" }), "clearDigits");
  assert.equal(key("Enter", { digits: "1" }), "commitDigits");
  assert.equal(key("Enter", { button: true }), null);
  assert.equal(key("7"), "digit");
  assert.equal(key("7", { panel: true }), null);
  assert.equal(key("7", { typing: true }), null);
  assert.equal(key("f", { modified: true }), null);
  assert.equal(key("ArrowLeft"), "channels");
  assert.equal(key("ArrowLeft", { button: true }), "left");
});

class FakeHls {
  static Events = { ERROR: "error", LEVEL_LOADED: "level" };
  static ErrorTypes = { MEDIA_ERROR: "media" };
  static made = [];
  static isSupported = () => true;
  audioTracks = [];
  subtitleTracks = [];
  levels = [];
  handlers = {};
  constructor() {
    FakeHls.made.push(this);
  }
  on(name, fn) {
    this.handlers[name] = fn;
  }
  loadSource(url) {
    this.url = url;
  }
  attachMedia() {}
  destroy() {
    this.gone = true;
  }
  recoverMediaError() {
    this.recovered = true;
  }
}

function fakeVideo() {
  const target = new EventTarget();
  return Object.assign(target, {
    paused: true,
    currentTime: 0,
    seekable: { length: 0 },
    textTracks: [],
    canPlayType: () => "",
    hasAttribute: () => false,
    pause() {
      this.paused = true;
      this.dispatchEvent(new Event("pause"));
    },
    play() {
      this.paused = false;
      return Promise.resolve();
    }
  });
}

function setup(playback) {
  globalThis.Hls = FakeHls;
  FakeHls.made = [];
  const state = {};
  const video = fakeVideo();
  const live = createLivePlayback({
    video,
    playback,
    loadHls: async () => {},
    change: (patch) => Object.assign(state, patch)
  });
  return { live, state, video };
}

test("quick changes ask the host in order and only open the last channel", async () => {
  const asked = [];
  let busy = 0;
  const { live } = setup(async (channel) => {
    assert.equal(++busy, 1, "one request at a time");
    asked.push(channel.id);
    await tick(20);
    busy -= 1;
    return `/play/${channel.id}`;
  });
  live.tune({ id: "a" });
  await tick();
  live.tune({ id: "b" });
  await tick();
  live.tune({ id: "c" });
  await tick(80);
  assert.deepEqual(asked, ["a", "c"]);
  assert.deepEqual(
    FakeHls.made.map((e) => e.url),
    ["/play/c"]
  );
  live.destroy();
  assert.ok(FakeHls.made[0].gone);
});

test("a stream taken over by another device is not fought over", async () => {
  let asked = 0;
  const { live, state } = setup(async () => `/play/${++asked}`);
  live.tune({ id: "a" });
  await tick(20);
  const [engine] = FakeHls.made;
  engine.handlers.error(null, { fatal: true, type: "network", response: { code: 401 } });
  assert.equal(state.status, "error");
  assert.match(state.error, /another device/);
  assert.ok(engine.gone);
  await tick(20);
  assert.equal(asked, 1);
  live.destroy();
});

test("a decoding fault is recovered once, then the stream is opened again", async () => {
  let asked = 0;
  const { live, state } = setup(async () => `/play/${++asked}`);
  live.tune({ id: "a" });
  await tick(20);
  const [engine] = FakeHls.made;
  const fault = { fatal: true, type: "media" };
  engine.handlers.error(null, fault);
  assert.ok(engine.recovered);
  assert.ok(!engine.gone);
  engine.handlers.error(null, fault);
  assert.ok(engine.gone);
  assert.equal(state.status, "loading");
  await tick(1100);
  assert.equal(asked, 2);
  live.destroy();
});

test("a refused channel shows the host's reason; pausing reaches the screen", async () => {
  const refused = setup(async () => {
    throw new Error("Too many people are watching right now. Try again later.");
  });
  refused.live.tune({ id: "a" });
  await tick(20);
  assert.equal(refused.state.status, "error");
  assert.match(refused.state.error, /Too many people/);
  refused.live.destroy();

  const { live, state, video } = setup(async () => "/play/a");
  live.tune({ id: "a" });
  await tick(20);
  live.togglePause();
  assert.equal(state.paused, true);
  live.togglePause();
  video.dispatchEvent(new Event("playing"));
  assert.equal(state.paused, false);
  live.destroy();
});

test("Safari plays HLS itself; a browser that only claims to uses hls.js", () => {
  const video = { canPlayType: () => "maybe" };
  assert.equal(playsNatively(video, FakeHls), false);
  assert.equal(playsNatively({ ...video, webkitShowPlaybackTargetPicker() {} }, FakeHls), true);
});
