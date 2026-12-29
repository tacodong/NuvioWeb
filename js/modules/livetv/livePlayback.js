// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
// Plays live channels in one <video>, so sound, full screen and picture in picture survive a change.
const RETRY = [1000, 3000];
/** A channel that played this long gets its retries back. */
const STEADY = 15_000;
/** The host probes a stream and may repackage it before its first playlist. */
const OPENING = 45_000;
/** The host ends a session after two quiet minutes, as when a laptop sleeps. */
const ASLEEP = 100_000;
const BEHIND = 15;

const ELSEWHERE = "This stream was stopped. Your account may be watching on another device.";

/** Safari plays HLS itself, with AirPlay; other browsers need hls.js even if they claim support. */
export function playsNatively(video, Hls = globalThis.Hls) {
  const native = Boolean(video.canPlayType("application/vnd.apple.mpegurl"));
  return native && ("webkitShowPlaybackTargetPicker" in video || (Hls && !Hls.isSupported()));
}

/**
 * `change(patch)` reports only what changed: status (loading, playing, error), error, paused,
 * blocked, behind, height, fps, audio and captions. Multiview passes `tuning` for hls.js, its own
 * words for a refused stream, and `replayable` for sources that may have an end. `playback` answers
 * with a playlist's address, or `{ file }` for one the browser opens itself.
 */
export function createLivePlayback({
  video,
  playback,
  loadHls,
  change,
  tuning,
  refused = ELSEWHERE,
  replayable = false
}) {
  let turn = 0;
  let hls = null;
  let channel = null;
  let tries = 0;
  let timer = 0;
  let opening = 0;
  let steady = 0;
  let alive = 0;
  let recovered = false;
  let wanted = true;
  let closed = false;
  let bandwidth = 0;
  let requests = Promise.resolve();
  let sampledAt = 0;
  const known = {};
  const listeners = [];

  function report(patch) {
    const news = {};
    for (const [key, value] of Object.entries(patch)) {
      const mark = value && typeof value === "object" ? JSON.stringify(value) : value;
      if (known[key] === mark) continue;
      known[key] = mark;
      news[key] = value;
    }
    if (Object.keys(news).length && !closed) change(news);
  }

  function release() {
    clearTimeout(timer);
    clearTimeout(opening);
    clearTimeout(steady);
    if (hls) {
      bandwidth = hls.bandwidthEstimate || bandwidth;
      hls.destroy();
      hls = null;
    }
    if (video.hasAttribute("src")) {
      video.removeAttribute("src");
      video.load();
    }
  }

  function start(wait = 0) {
    const mine = ++turn;
    release();
    recovered = false;
    report({ status: "loading", error: "", blocked: false, behind: false });
    timer = setTimeout(() => void open(mine), wait);
  }

  async function open(mine) {
    opening = setTimeout(() => fail(mine, ""), OPENING);
    let url;
    try {
      // The host keeps one stream per account, so requests go out in order: the last one wins.
      const request = requests.then(() => (mine === turn ? playback(channel) : null));
      requests = request.catch(() => {});
      url = await request;
    } catch (error) {
      if (mine === turn) stop(error.message);
      return;
    }
    if (mine !== turn) return;
    const native = Boolean(url.file) || playsNatively(video);
    if (!native) {
      await loadHls().catch(() => {});
      if (mine !== turn) return;
    }
    alive = Date.now();
    const Hls = globalThis.Hls;
    if (url.file) video.src = url.file;
    else if (native || !Hls?.isSupported()) {
      if (!video.canPlayType("application/vnd.apple.mpegurl"))
        return stop("This browser can’t play live channels.");
      video.src = url;
    } else attach(mine, Hls, url);
    if (wanted) play();
  }

  function attach(mine, Hls, url) {
    const engine = new Hls({
      // Little is kept on either side: this is live, and phones have little memory to spare.
      maxBufferLength: 20,
      maxMaxBufferLength: 30,
      backBufferLength: 30,
      capLevelToPlayerSize: true,
      manifestLoadingTimeOut: OPENING - 5000,
      manifestLoadingMaxRetry: 1,
      ...(bandwidth && { abrEwmaDefaultEstimate: bandwidth }),
      ...tuning
    });
    hls = engine;
    engine.on(Hls.Events.LEVEL_LOADED, () => {
      alive = Date.now();
    });
    engine.on(Hls.Events.ERROR, (_, event) => {
      if (!event.fatal || mine !== turn) return;
      if (event.type === Hls.ErrorTypes.MEDIA_ERROR && !recovered) {
        recovered = true;
        engine.recoverMediaError();
        if (wanted) play();
        return;
      }
      if (event.response?.code === 401 && Date.now() - alive < ASLEEP) return stop(refused);
      fail(mine, "");
    });
    engine.loadSource(url);
    engine.attachMedia(video);
  }

  function fail(mine, message) {
    if (mine !== turn || closed) return;
    const wait = RETRY[tries];
    if (wait === undefined) return stop(message);
    tries += 1;
    start(wait);
  }

  function stop(message) {
    turn += 1;
    release();
    report({ status: "error", error: message || "" });
  }

  function play() {
    video.play().then(
      () => report({ blocked: false }),
      (error) => error?.name === "NotAllowedError" && report({ blocked: true })
    );
  }

  const edge = () => {
    if (hls?.liveSyncPosition) return hls.liveSyncPosition;
    const { seekable } = video;
    return seekable.length ? seekable.end(seekable.length - 1) - 6 : video.currentTime;
  };

  function captionTracks() {
    const tracks = [...(video.textTracks || [])];
    if (!hls) return tracks.filter((t) => t.kind === "subtitles" || t.kind === "captions");
    // Closed captions only show themselves once they carry text.
    return tracks.filter((t) => t.kind === "captions" && t.cues?.length);
  }

  function captionOptions() {
    const listed = hls
      ? hls.subtitleTracks.map((t, i) => ({
          id: `s${i}`,
          label: t.name || t.lang || `Subtitles ${i + 1}`,
          on: hls.subtitleDisplay && hls.subtitleTrack === i
        }))
      : [];
    return [
      ...listed,
      ...captionTracks().map((t, i) => ({
        id: `c${i}`,
        label: t.label || t.language || `Captions ${i + 1}`,
        on: t.mode === "showing"
      }))
    ];
  }

  const audioList = () => (hls ? hls.audioTracks : [...(video.audioTracks || [])]);
  function audioOptions() {
    return audioList().map((t, i) => ({
      id: i,
      label: t.name || t.label || t.lang || t.language || `Audio ${i + 1}`,
      on: hls ? hls.audioTrack === i : t.enabled
    }));
  }

  function sample(force) {
    const now = Date.now();
    if (!force && now - sampledAt < 2000) return;
    sampledAt = now;
    report({
      behind: known.status === "playing" && edge() - video.currentTime > BEHIND,
      height: video.videoHeight || 0,
      fps: Number(hls?.levels?.[hls.currentLevel]?.frameRate) || 0,
      audio: audioOptions(),
      captions: captionOptions()
    });
  }

  function on(name, handler) {
    video.addEventListener(name, handler);
    listeners.push([name, handler]);
  }
  on("playing", () => {
    clearTimeout(opening);
    clearTimeout(steady);
    steady = setTimeout(() => (tries = 0), STEADY);
    report({ status: "playing", error: "", paused: false, blocked: false });
    sample(true);
  });
  on("waiting", () => known.status === "playing" && report({ status: "loading" }));
  // Picture in picture and headphones have their own play and pause buttons.
  on("pause", () => {
    if (!hasSource() || video.ended) return;
    wanted = false;
    report({ paused: true });
  });
  on("timeupdate", () => {
    if (known.status === "loading" && !video.paused && video.readyState > 2)
      report({ status: "playing" });
    sample(false);
  });
  on("error", () => {
    if (!hls && hasSource()) fail(turn, "");
  });
  on("ended", () => {
    if (replayable && Number.isFinite(video.duration)) report({ paused: true });
    else fail(turn, "");
  });
  on("play", () => (wanted = true));
  const hasSource = () => Boolean(hls || video.hasAttribute("src"));

  return {
    tune(next, wait) {
      channel = next;
      tries = 0;
      wanted = true;
      report({ paused: false, audio: [], captions: [], height: 0, fps: 0 });
      start(wait);
    },
    retry() {
      tries = 0;
      wanted = true;
      report({ paused: false });
      start();
    },
    /** Lets go of the stream and its decoder until `retry`. */
    hold() {
      turn += 1;
      release();
      report({ status: "held", error: "" });
    },
    togglePause() {
      if (!hasSource()) return;
      wanted = video.paused;
      if (wanted) play();
      else video.pause();
    },
    goLive() {
      video.currentTime = edge();
      wanted = true;
      play();
      report({ behind: false });
    },
    pickAudio(id) {
      if (hls) hls.audioTrack = id;
      else audioList().forEach((t, i) => (t.enabled = i === id));
      sample(true);
    },
    /** `null` turns captions off. */
    pickCaptions(id) {
      if (hls) {
        hls.subtitleDisplay = Boolean(id?.startsWith("s"));
        hls.subtitleTrack = hls.subtitleDisplay ? Number(id.slice(1)) : -1;
      }
      captionTracks().forEach((t, i) => (t.mode = id === `c${i}` ? "showing" : "hidden"));
      sample(true);
    },
    destroy() {
      closed = true;
      turn += 1;
      release();
      for (const [name, handler] of listeners) video.removeEventListener(name, handler);
    }
  };
}
