import assert from "node:assert/strict";
import test from "node:test";
import {
  createPlaybackReadout,
  playbackStatsEnabled,
  readySeconds,
  setPlaybackStatsEnabled
} from "./playbackReadout.js";

const film = (currentTime, end, extra = {}) => ({
  currentTime,
  videoHeight: 1080,
  seeking: false,
  buffered: { length: 1, start: () => 0, end: () => end },
  getVideoPlaybackQuality: () => ({ totalVideoFrames: 2400, droppedVideoFrames: 12 }),
  ...extra
});
const find = (rows, label) => rows.find(([name]) => name === label)?.[1];

function stoppedWith(video, source) {
  let time = 100_000;
  const readout = createPlaybackReadout({ now: () => time });
  readout.playing();
  readout.waiting(video, source);
  time += 1500;
  readout.playing();
  readout.sample(video, source);
  return readout.rows({ mode: "Remux", video, source });
}

test("ready time is measured from the current moment", () => {
  assert.equal(readySeconds(film(10, 30)), 20);
  assert.equal(readySeconds(film(40, 30)), 0);
});

test("a stop says whether the data, the repackaging or the device was late", () => {
  const mib = 1024 * 1024;
  assert.match(find(stoppedWith(film(10, 10.1), null), "Last stop"), /^Ran out of video.*1\.5 s/);
  assert.match(
    find(stoppedWith(film(10, 10.1), { sourceCacheAheadBytes: 40 * mib }), "Last stop"),
    /slow to prepare/
  );
  assert.match(find(stoppedWith(film(10, 30), null), "Last stop"), /couldn’t keep up/);
});

test("waiting before playback starts or after a jump is not a stop", () => {
  let time = 100_000;
  const readout = createPlaybackReadout({ now: () => time });
  const video = film(10, 10);
  readout.waiting(video, null);
  readout.playing();
  readout.seeking();
  time += 1000;
  readout.waiting(video, null);
  readout.sample(video, null);
  assert.equal(find(readout.rows({ mode: "Direct", video }), "Stops"), "0");
});

test("the download speed is set beside what the video needs", () => {
  let time = 0;
  const readout = createPlaybackReadout({ now: () => time });
  const video = film(10, 30);
  const source = { size: 9e9, sourceDurationS: 7200, bytes: 0 };
  readout.sample(video, source);
  time = 10_000;
  source.bytes = 25e6;
  readout.sample(video, source);
  assert.equal(
    find(readout.rows({ mode: "Remux", video, source }), "Downloading"),
    "20.0 Mbps · this video averages 10.0 Mbps"
  );
});

test("the choice is remembered, and storage that refuses is harmless", () => {
  const kept = new Map();
  const storage = {
    getItem: (key) => kept.get(key) ?? null,
    setItem: (key, value) => kept.set(key, value),
    removeItem: (key) => kept.delete(key)
  };
  setPlaybackStatsEnabled(true, storage);
  assert.equal(playbackStatsEnabled(storage), true);
  setPlaybackStatsEnabled(false, storage);
  assert.equal(playbackStatsEnabled(storage), false);
  setPlaybackStatsEnabled(true, null);
  assert.equal(playbackStatsEnabled(null), false);
});

test("Decode Only reports its own ready, downloaded and lost figures", () => {
  const video = film(10, 0);
  const source = {
    bufferedRanges: [[9, 10.2]],
    downloadedRanges: [[0, 70]],
    outputFrames: 300,
    droppedFrames: 4,
    bytes: 0
  };
  assert.equal(readySeconds(video, source).toFixed(1), "0.2");
  const rows = stoppedWith(video, source);
  assert.match(find(rows, "Last stop"), /slow to prepare/);
  assert.equal(find(rows, "Downloaded"), "60 s ahead");
});
