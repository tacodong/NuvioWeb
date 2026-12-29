import assert from "node:assert/strict";
import test from "node:test";
import { posterArtFailed, posterFrameAttributes, posterImage, posterSources } from "./posterArt.js";

// Runs the inline handler the way a browser would, against a stand-in image.
const fail = (image) => new Function(posterArtFailed).call(image);
const stand = (rest) => {
  const added = [];
  return {
    dataset: { fallbackSrcs: rest.map(encodeURIComponent).join("|") },
    src: "https://a.example/gone.jpg",
    parentElement: { classList: { add: (name) => added.push(name) } },
    added
  };
};

test("blank, missing and repeated addresses are not worth trying", () => {
  assert.deepEqual(posterSources("", null, undefined, " ", "null", "a", "b", "a"), ["a", "b"]);
});

test("each other address is tried before the title shows", () => {
  const image = stand(["https://a.example/x|y.jpg", "https://a.example/c.jpg"]);
  fail(image);
  assert.equal(image.src, "https://a.example/x|y.jpg");
  fail(image);
  assert.equal(image.src, "https://a.example/c.jpg");
  assert.deepEqual(image.added, []);
  fail(image);
  assert.deepEqual(image.added, ["is-art-missing"]);
});

test("a title with no address starts as a plain card with its name", () => {
  const frame = posterFrameAttributes("card", 'Tom & "Jerry"', []);
  assert.match(frame, /class="card is-art-missing"/);
  assert.match(frame, /data-art-title="Tom &amp; &quot;Jerry&quot;"/);
  assert.equal(posterImage("art", []), "");
});

test("addresses cannot break out of the markup", () => {
  assert.doesNotMatch(posterImage("art", ['x" onload="bad()', "y' z"]), /" onload="bad/);
});
