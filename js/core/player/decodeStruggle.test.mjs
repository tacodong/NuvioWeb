import assert from "node:assert/strict";
import test from "node:test";
import { createDecodeStruggle } from "./decodeStruggle.js";

const ready = { position: 100, downloadedRanges: [[40, 180]], videoCodecString: "avc1.640028" };

function device(canRemux = true) {
  const clock = { time: 1_000_000 };
  const struggle = createDecodeStruggle({ now: () => clock.time, canRemux: () => canRemux });
  const stop = (snapshot = ready, later = 20_000) => {
    clock.time += later;
    return struggle.waiting(snapshot);
  };
  return { struggle, stop };
}

test("three stops with the film already downloaded mean the device is too slow", () => {
  const { stop } = device();
  assert.deepEqual([stop(), stop(), stop()], [false, false, true]);
});

test("stops spread over a long film do not add up", () => {
  const { stop } = device();
  assert.deepEqual(
    [1, 2, 3, 4].map(() => stop(ready, 160_000)),
    [false, false, false, false]
  );
});

test("a slow connection is not the device's fault", () => {
  const { stop } = device();
  const late = { ...ready, downloadedRanges: [[40, 101]] };
  assert.deepEqual([stop(late), stop(late), stop(late), stop(null)], [false, false, false, false]);
});

test("waiting after a jump or a hidden tab does not count", () => {
  const { struggle, stop } = device();
  for (let i = 0; i < 4; i++) {
    struggle.unsettle();
    assert.equal(stop(ready, 1000), false);
  }
});

test("a video the browser cannot play itself stays in Decode Only", () => {
  const { stop } = device(false);
  assert.deepEqual([stop(), stop(), stop()], [false, false, false]);
});
