// Decode Only keeps about a second of decoded video on most devices, so a slow
// processor shows as repeated stops even when the file has already downloaded.
const STOPS = 3;
const WINDOW = 5 * 60_000;
/** With this much downloaded, the wait was for the decoder and not the connection. */
const DOWNLOADED_SECONDS = 3;
/** Jumping or returning to the tab also waits for the decoder once. */
const SETTLE = 5000;

const ahead = (ranges, time) => {
  const range = ranges?.find(([start, end]) => start <= time + 0.1 && end >= time);
  return range ? range[1] - time : 0;
};

/** The browser's own player must accept the video, or switching would only lose the picture. */
function playsRemuxed(codec) {
  return Boolean(
    codec && globalThis.MediaSource?.isTypeSupported?.(`video/mp4; codecs="${codec}"`)
  );
}

export function createDecodeStruggle({ now = Date.now, canRemux = playsRemuxed } = {}) {
  let stops = [];
  let settledAt = 0;
  return {
    /** The position jumped, or the tab was hidden. */
    unsettle() {
      settledAt = now() + SETTLE;
    },
    reset() {
      stops = [];
    },
    /** Returns true once this device has shown it can't keep up with Decode Only. */
    waiting(snapshot) {
      const at = now();
      if (
        at < settledAt ||
        ahead(snapshot?.downloadedRanges, snapshot?.position) < DOWNLOADED_SECONDS
      )
        return false;
      stops = [...stops.filter((stop) => at - stop < WINDOW), at];
      return stops.length >= STOPS && canRemux(snapshot.videoCodecString);
    }
  };
}
