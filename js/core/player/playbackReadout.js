// What the "Playback stats" overlay says: how much video is ready, and why it last stopped.
// It holds no addresses or titles, because people share photos of it.
const KEY = "nuvio:playbackStats";
const WINDOW = 60_000;
/** A stop with this little ready means the data had not arrived. */
const EMPTY_SECONDS = 0.5;
/** Waiting right after a jump is expected. */
const SEEK_GRACE = 3000;
/** Downloaded but not yet handed to the player: the repackaging was the slow part. */
const BACKLOG_BYTES = 8 * 1024 * 1024;
const BACKLOG_SECONDS = 3;

export function playbackStatsEnabled(storage = globalThis.localStorage) {
  try {
    return storage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function setPlaybackStatsEnabled(on, storage = globalThis.localStorage) {
  try {
    if (on) storage.setItem(KEY, "1");
    else storage.removeItem(KEY);
  } catch {
    // Private windows may refuse storage; the overlay then lasts for this video.
  }
}

function secondsAhead(ranges, time) {
  const range = ranges.find(([start, end]) => time >= start - 0.1 && time <= end);
  return range ? range[1] - time : 0;
}

/** Seconds of video ready after the current moment. Decode Only reports its own ranges. */
export function readySeconds(video, source) {
  const { buffered, currentTime } = video;
  const ranges =
    source?.bufferedRanges ||
    Array.from({ length: buffered?.length || 0 }, (_, i) => [buffered.start(i), buffered.end(i)]);
  return secondsAhead(ranges, currentTime);
}

/** Seconds downloaded after the current moment, or null when the player cannot tell. */
function downloadedSeconds(video, source) {
  return source?.downloadedRanges ? secondsAhead(source.downloadedRanges, video.currentTime) : null;
}

const CAUSES = {
  data: "Ran out of video: the connection or source was too slow",
  repackaging: "Video had arrived, but this device was slow to prepare it",
  device: "Video was ready, but this device couldn’t keep up"
};

/** `source` is the snapshot of the in-browser remuxer or decoder, or null when the browser opens the file itself. */
export function createPlaybackReadout({ now = Date.now } = {}) {
  let samples = [];
  let played = false;
  let soughtAt = -Infinity;
  let waitingSince = null;
  let waitingAt = 0;
  let stops = 0;
  let last = null;

  function why(video, source) {
    if (readySeconds(video, source) > EMPTY_SECONDS) return "device";
    return downloadedSeconds(video, source) > BACKLOG_SECONDS ||
      Number(source?.sourceCacheAheadBytes) > BACKLOG_BYTES
      ? "repackaging"
      : "data";
  }

  return {
    playing() {
      played = true;
      if (waitingSince !== null && last) last.seconds = (now() - waitingSince) / 1000;
      waitingSince = null;
    },
    /** The picture moves again; some players say so only by their clock. */
    moved(video) {
      if (waitingSince !== null && video.currentTime > waitingAt + 0.05) this.playing();
    },
    seeking() {
      soughtAt = now();
    },
    waiting(video, source) {
      if (!played || waitingSince !== null || video.seeking || now() - soughtAt < SEEK_GRACE)
        return;
      waitingSince = now();
      waitingAt = video.currentTime;
      stops += 1;
      last = { at: waitingSince, ready: readySeconds(video, source), cause: why(video, source) };
    },
    sample(video, source) {
      const at = now();
      const quality = video.getVideoPlaybackQuality?.() || {};
      const next = {
        at,
        ready: readySeconds(video, source),
        bytes: Number.isFinite(source?.bytes) ? source.bytes : null,
        frames: source?.outputFrames ?? quality.totalVideoFrames ?? 0,
        lost: source?.droppedFrames ?? quality.droppedVideoFrames ?? 0
      };
      const before = samples.at(-1);
      // A new source starts its counters again.
      if (before && (next.frames < before.frames || next.bytes < before.bytes)) samples = [];
      samples = [...samples.filter((s) => at - s.at <= WINDOW), next];
    },
    rows({ mode, video, source, memory }) {
      const newest = samples.at(-1);
      if (!newest) return [];
      const oldest = samples[0];
      const recent = samples.find((s) => newest.at - s.at <= 10_000) || oldest;
      const rows = [["Mode", [mode, video.videoHeight && `${video.videoHeight}p`]]];
      const lowest = Math.min(...samples.map((s) => s.ready));
      rows.push([
        "Ready to play",
        [`${newest.ready.toFixed(1)} s`, `lowest in the last minute ${lowest.toFixed(1)} s`]
      ]);
      const downloaded = downloadedSeconds(video, source);
      if (downloaded !== null) rows.push(["Downloaded", [`${downloaded.toFixed(0)} s ahead`]]);
      const size = source?.size || source?.sourceSizeBytes;
      const length = source?.sourceDurationS || source?.duration;
      if (newest.bytes !== null) {
        const elapsed = (newest.at - recent.at) / 1000;
        const speed = elapsed ? ((newest.bytes - recent.bytes) * 8) / elapsed / 1e6 : 0;
        const need = size > 0 && length > 0 ? (size * 8) / length / 1e6 : 0;
        rows.push([
          "Downloading",
          [`${speed.toFixed(1)} Mbps`, need && `this video averages ${need.toFixed(1)} Mbps`]
        ]);
      }
      const frames = newest.frames - oldest.frames;
      const lost = newest.lost - oldest.lost;
      rows.push(["Lost frames", [`${lost} of ${frames} in the last minute`]]);
      rows.push(["Stops", [String(stops)]]);
      if (last) {
        const ago = Math.round((now() - last.at) / 1000);
        rows.push([
          "Last stop",
          [
            CAUSES[last.cause],
            `${last.ready.toFixed(1)} s ready`,
            last.seconds && `lasted ${last.seconds.toFixed(1)} s`,
            ago < 60 ? `${ago} s ago` : `${Math.round(ago / 60)} min ago`
          ]
        ]);
      }
      const limit = Number(source?.compressedByteBudget) / 1048576;
      rows.push([
        "Memory",
        [
          memory ? `${memory} GB reported` : "not reported",
          limit > 0 && `${Math.round(limit)} MB for video`
        ]
      ]);
      return rows.map(([label, parts]) => [label, parts.filter(Boolean).join(" · ")]);
    }
  };
}

/** Draws the overlay over the player until `destroy()`. */
export function attachPlaybackReadout({ video, host, mode, source }) {
  const readout = createPlaybackReadout();
  const box = document.createElement("div");
  box.className = "player-playback-stats";
  box.setAttribute("aria-hidden", "true");
  host.append(box);
  const draw = () => {
    readout.sample(video, source());
    const rows = readout.rows({
      mode: mode(),
      video,
      source: source(),
      memory: globalThis.navigator?.deviceMemory
    });
    box.replaceChildren(
      ...rows.map(([label, text]) => {
        const row = document.createElement("div");
        const name = document.createElement("b");
        name.textContent = label;
        row.append(name, text);
        return row;
      })
    );
  };
  const events = {
    playing: () => readout.playing(),
    timeupdate: () => readout.moved(video),
    seeking: () => readout.seeking(),
    waiting: () => readout.waiting(video, source())
  };
  for (const [name, handler] of Object.entries(events)) video.addEventListener(name, handler);
  // A hidden tab stops drawing, so its first wait afterwards says nothing about the film.
  document.addEventListener("visibilitychange", events.seeking);
  const timer = setInterval(draw, 1000);
  draw();
  return {
    destroy() {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", events.seeking);
      for (const [name, handler] of Object.entries(events))
        video.removeEventListener(name, handler);
      box.remove();
    }
  };
}
