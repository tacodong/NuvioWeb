// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
// Multiview: up to four streams side by side, one with sound. Addon streams come straight from
// their own site; a Live TV channel can be one of them, because the host keeps one per account.
import { h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { Icon } from "./icons.js";
import { Control, Panel, sound } from "./live.js";
import { createLivePlayback } from "./livePlayback.js";
import { MenuItem } from "./modern.js";
import { createStrain, multiviewKey, sendable, streamKind } from "./multiviewRules.js";

const QUIET_AFTER = 4000;
const NOTICE_STAYS = 5000;
const CHECK = 5000;
/** A stream that has just started drops frames while the decoder warms up. */
const SETTLE = 12_000;
/** A quick look at another tab should not restart anything. */
const AWAY = 10_000;
/** Which stream had the sound and the large pane, for the way back from the full player. */
const last = { loud: "", spot: "" };
const CANNOT = "This browser can’t play this kind of stream next to others.";
// Small buffers: up to four streams share the memory. The picture size picks the quality.
const TUNING = {
  maxBufferLength: 12,
  maxMaxBufferLength: 20,
  maxBufferSize: 20_000_000,
  backBufferLength: 5,
  ignoreDevicePixelRatio: true
};

function Pane({ tile, api, loadHls, loud, muted, volume, held, spot, act, register }) {
  const video = useRef(null);
  const playback = useRef(null);
  const [state, setState] = useState({ status: "loading", error: "" });
  const status = useRef("loading");
  const played = useRef(0);
  useEffect(() => {
    const node = video.current;
    const leaving = new AbortController();
    const headers = sendable(tile.headers);
    node.muted = !loud || muted;
    node.volume = volume;
    const open = async () => {
      if (tile.channelId) return api.playback(tile.channelId);
      const kind = await streamKind(tile.url, { headers, signal: leaving.signal });
      if (kind === "dash" || kind === "other") throw new Error(CANNOT);
      return kind === "file" ? { file: tile.url } : tile.url;
    };
    playback.current = createLivePlayback({
      video: node,
      playback: open,
      loadHls,
      replayable: !tile.channelId,
      ...(!tile.channelId && { refused: "The addon’s site refused this stream." }),
      tuning: {
        ...TUNING,
        ...(Object.keys(headers).length && {
          xhrSetup: (xhr) => {
            for (const [name, value] of Object.entries(headers)) xhr.setRequestHeader(name, value);
          }
        })
      },
      change: (patch) => {
        if (patch.status) status.current = patch.status;
        if (patch.status === "playing" && !played.current) played.current = Date.now();
        // A page opened without a click may only play silently.
        if (patch.blocked && !node.muted) {
          node.muted = true;
          act.current.silenced();
          playback.current.togglePause();
          return;
        }
        setState((old) => ({ ...old, ...patch }));
      }
    });
    let frames = 0;
    let lost = 0;
    register(tile.id, {
      sample() {
        const q = node.getVideoPlaybackQuality?.() || {
          totalVideoFrames: 0,
          droppedVideoFrames: 0
        };
        // The counters start again with each new source.
        const fresh = q.totalVideoFrames < frames;
        const news = {
          frames: q.totalVideoFrames - (fresh ? 0 : frames),
          lost: q.droppedVideoFrames - (fresh ? 0 : lost),
          stalled: status.current === "loading"
        };
        frames = q.totalVideoFrames;
        lost = q.droppedVideoFrames;
        const settled = played.current && Date.now() - played.current > SETTLE;
        return settled && ["playing", "loading"].includes(status.current) ? news : null;
      }
    });
    if (!held) playback.current.tune(tile);
    return () => {
      leaving.abort();
      register(tile.id, null);
      playback.current.destroy();
    };
  }, []);
  useEffect(() => {
    video.current.muted = !loud || muted;
    video.current.volume = volume;
  }, [loud, muted, volume]);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    played.current = 0;
    if (held) playback.current.hold();
    else playback.current.retry();
  }, [Boolean(held)]);
  const failed = state.status === "error" && !held;
  const button = (label, onClick) => h("button", { type: "button", onClick }, label);
  return h(
    "section",
    {
      class: `mv-pane${loud ? " has-sound" : ""}${spot ? " is-spot" : ""}`,
      "aria-label": tile.title
    },
    h("video", { ref: video, playsInline: true }),
    h("button", {
      type: "button",
      class: "mv-pick",
      "aria-label": loud ? `${tile.title}, sound on` : `Hear ${tile.title}`,
      "aria-pressed": loud,
      onClick: () => act.current.listen(tile.id),
      onDblClick: () => act.current.enlarge(tile.id)
    }),
    state.status === "loading" &&
      !held &&
      h("div", { class: "lpl-ring", role: "status", "aria-label": `Loading ${tile.title}` }),
    held === "strain" &&
      h(
        "div",
        { class: "mv-note", role: "status" },
        h("b", null, "Paused"),
        h("p", null, "This device or connection was struggling, so the others can play smoothly."),
        button("Play again", () => act.current.release(tile.id))
      ),
    failed &&
      h(
        "div",
        { class: "mv-note", role: "alert" },
        h("b", null, `${tile.title} isn’t playing`),
        h("p", null, state.error || "It may be offline, or its site may not allow it here."),
        button("Try again", () => playback.current.retry()),
        button("Choose another", () => act.current.choose(tile.id)),
        tile.url && button("Open by itself", () => act.current.alone(tile))
      ),
    h(
      "div",
      { class: "mv-foot" },
      loud && h(Icon, { name: muted ? "soundOff" : "sound", size: 20 }),
      h("div", null, h("b", null, tile.title), tile.detail && h("small", null, tile.detail)),
      h(Control, {
        icon: spot ? "unfull" : "full",
        label: spot ? "Same size" : "Make larger",
        onClick: () => act.current.enlarge(tile.id)
      }),
      h(Control, {
        icon: "refresh",
        label: "Reload stream",
        onClick: () => (held ? act.current.release(tile.id) : playback.current.retry())
      }),
      h(Control, {
        icon: "close",
        label: "Remove",
        onClick: () => act.current.remove(tile.id)
      })
    )
  );
}

function Row({ title, detail, image, onClick }) {
  const [broken, setBroken] = useState(false);
  return h(
    "button",
    { type: "button", class: "lpl-row mv-row", onClick },
    image &&
      !broken &&
      h("img", {
        src: image,
        alt: "",
        loading: "lazy",
        referrerPolicy: "no-referrer",
        onError: () => setBroken(true)
      }),
    h("span", null, h("b", null, title), detail && h("small", null, detail))
  );
}

/** Addon catalogs, then their games or channels, then the streams of one. */
function Picker({ sources, taken, pick, close, backRef }) {
  const [trail, setTrail] = useState([{ kind: "catalogs", title: "Add a stream" }]);
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState("Loading…");
  const [more, setMore] = useState(0);
  const request = useRef(null);
  const page = trail[trail.length - 1];
  const open = (next) => setTrail([...trail, next]);
  const back = trail.length > 1 ? () => setTrail(trail.slice(0, -1)) : null;
  backRef.current = back || close;

  async function load(skip = 0) {
    request.current?.abort();
    const { signal } = (request.current = new AbortController());
    const show = (list, empty = "") => {
      if (signal.aborted) return;
      setRows(list);
      setStatus(list.length ? "" : empty);
    };
    setMore(0);
    if (!skip) show([], "Loading…");
    try {
      if (page.kind === "catalogs")
        show(
          await sources.catalogs(),
          "None of your addons has a live or sports list. Add one in Addons, or open a stream list and choose Add to Multiview."
        );
      else if (page.kind === "options")
        show(page.catalog.required[0].options.map((name) => ({ name })));
      else if (page.kind === "items") {
        const data = await sources.items(page.catalog, page.extra, skip, signal);
        const old = skip ? rows : [];
        const news = data.items.filter((i) => !old.some((o) => o.id === i.id));
        show([...old, ...news], "Nothing is listed here right now.");
        if (!signal.aborted && news.length && page.catalog.supportsSkip)
          setMore(skip + data.items.length);
      } else {
        let latest = [];
        await sources.streams(page.item, signal, (tiles) => {
          latest = tiles;
          show(tiles, "Looking for streams…");
        });
        show(latest, "No stream that Multiview can play was found.");
      }
    } catch (error) {
      if (!signal.aborted) setStatus(error.message || "That didn’t load. Try again.");
    }
  }
  useEffect(() => {
    void load();
    return () => request.current?.abort();
  }, [trail]);

  const open1 = (catalog) =>
    open(
      catalog.required.length
        ? { kind: "options", title: catalog.catalogName, catalog }
        : { kind: "items", title: catalog.catalogName, catalog, extra: {} }
    );
  const row = {
    catalogs: (c) => ({ title: c.catalogName, detail: c.addonName, onClick: () => open1(c) }),
    options: (o) => ({
      title: o.name,
      onClick: () => {
        const [first, ...others] = page.catalog.required;
        const extra = { [first.name]: o.name };
        for (const e of others) extra[e.name] = e.options[0];
        open({ kind: "items", title: o.name, catalog: page.catalog, extra });
      }
    }),
    items: (i) => ({
      title: i.name,
      detail: i.releaseInfo || "",
      image: i.logo || i.poster,
      onClick: () => open({ kind: "streams", title: i.name, item: i })
    }),
    streams: (t) => ({
      title: t.detail || t.title,
      detail: taken.has(t.id) ? "Already in Multiview" : "",
      onClick: () => pick(t)
    })
  }[page.kind];
  return h(
    Panel,
    { key: trail.length, title: page.title, close, back },
    h(
      "div",
      { class: "lpl-scroll" },
      status && h("p", { role: "status" }, status),
      rows.map((r, i) => h(Row, { key: r.id || `${r.addonId}${r.catalogId}${i}`, ...row(r) })),
      more > 0 && h(MenuItem, { label: "Show more", onClick: () => void load(more) })
    )
  );
}

export function Multiview({ api, loadHls, tray, limit, sources, back, bindBack, play }) {
  const [tiles, setTiles] = useState(() => tray.list());
  const [loud, setLoud] = useState(last.loud);
  const [level, setLevel] = useState(() => ({ ...sound }));
  const [spot, setSpot] = useState(last.spot);
  /** Streams paused because the device struggled. */
  const [tired, setTired] = useState(() => new Set());
  const [away, setAway] = useState(false);
  /** The pane being filled: "" for none, "new", or the id of the stream to replace. */
  const [choosing, setChoosing] = useState("");
  const [quiet, setQuiet] = useState(false);
  const [notice, setNotice] = useState("");
  const [full, setFull] = useState(false);
  const root = useRef(null);
  const panes = useRef(new Map());
  const timers = useRef({});
  const pickerBack = useRef(null);
  const strain = useRef(createStrain());
  const later = (name, wait, fn) => {
    clearTimeout(timers.current[name]);
    timers.current[name] = setTimeout(fn, wait);
  };
  const say = (text) => {
    setNotice(text);
    later("notice", NOTICE_STAYS, () => setNotice(""));
  };
  function wake() {
    setQuiet(false);
    later("quiet", QUIET_AFTER, () => {
      if (!root.current?.querySelector(":focus-visible")) setQuiet(true);
    });
  }
  useEffect(() => tray.subscribe(setTiles), []);
  // The sound moves on when its stream is removed or replaced.
  const heard = tiles.some((t) => t.id === loud) ? loud : tiles[0]?.id || "";
  const large = tiles.some((t) => t.id === spot) ? spot : tiles.length === 3 ? tiles[0].id : "";

  function setSound(patch) {
    Object.assign(sound, patch);
    setLevel({ ...sound });
  }
  const forget = (id) => {
    strain.current.reset();
    setTired((old) => new Set([...old].filter((t) => t !== id)));
  };
  const actions = {
    listen: (id) => {
      setLoud(id);
      if (sound.muted) setSound({ muted: false });
      if (tired.has(id)) forget(id);
    },
    silenced: () => {
      setSound({ muted: true });
      say("Your browser muted this. Select a picture for sound.");
    },
    enlarge: (id) => setSpot(spot === id || large === id ? "" : id),
    remove: (id) => {
      forget(id);
      tray.remove(id);
    },
    release: forget,
    choose: setChoosing,
    alone: (tile) => {
      play(tile.url, tile.title, tile.headers);
    },
    pick: (tile) => {
      const id = choosing === "new" ? undefined : choosing;
      const answer = tray.add(tile, id);
      if (answer === "already") return say("That stream is already here.");
      if (id && id === heard) setLoud(tile.id);
      setChoosing("");
    },
    back: () => (choosing ? pickerBack.current?.() : back()),
    mute: () => setSound({ muted: !sound.muted }),
    fullscreen: () => {
      if (document.fullscreenElement) void document.exitFullscreen();
      else root.current.requestFullscreen?.().catch(() => {});
    }
  };
  const act = useRef(null);
  act.current = actions;
  const latest = useRef(null);
  latest.current = { tiles, heard, tired, away, choosing };

  useEffect(() => {
    root.current.focus({ preventScroll: true });
    wake();
    const onKey = (event) => {
      const now = latest.current;
      const action = multiviewKey({
        key: event.key,
        repeat: event.repeat,
        modified: event.ctrlKey || event.metaKey || event.altKey || event.isComposing,
        typing: /^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName),
        panel: Boolean(now.choosing)
      });
      wake();
      if (action === null) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (typeof action === "number") {
        if (now.tiles[action]) act.current.listen(now.tiles[action].id);
      } else act.current[action]();
    };
    const onFull = () => setFull(Boolean(document.fullscreenElement));
    const onHide = () => {
      if (document.hidden) later("away", AWAY, () => setAway(true));
      else {
        clearTimeout(timers.current.away);
        setAway(false);
      }
    };
    window.addEventListener("keydown", onKey, true);
    document.addEventListener("fullscreenchange", onFull);
    document.addEventListener("visibilitychange", onHide);
    const watch = setInterval(() => {
      const now = latest.current;
      if (document.hidden || now.away) return strain.current.reset();
      const samples = [...panes.current.values()].map((p) => p.sample()).filter(Boolean);
      if (!strain.current.check(samples)) return;
      const last = now.tiles.filter((t) => t.id !== now.heard && !now.tired.has(t.id)).pop();
      if (last) setTired(new Set([...now.tired, last.id]));
    }, CHECK);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.removeEventListener("fullscreenchange", onFull);
      document.removeEventListener("visibilitychange", onHide);
      clearInterval(watch);
      Object.values(timers.current).forEach(clearTimeout);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      bindBack(null);
    };
  }, []);
  useEffect(() => {
    // Without a handler, the app's own Back leaves the page.
    bindBack(choosing ? () => pickerBack.current?.() : null);
    if (!choosing) root.current.focus({ preventScroll: true });
  }, [choosing]);

  Object.assign(last, { loud: heard, spot });

  // Behind another tab only the sound goes on.
  const heldFor = (id) => (tired.has(id) ? "strain" : away && id !== heard ? "away" : "");
  const room = tiles.length < limit;
  const add = () => setChoosing("new");
  const side = Math.max(1, tiles.length - 1);
  return h(
    "section",
    {
      ref: root,
      class: `lpl mv${quiet && tiles.length && !choosing ? " is-quiet" : ""}`,
      tabIndex: -1,
      "aria-label": "Multiview",
      onPointerMove: wake,
      onPointerDown: wake,
      onFocusIn: wake
    },
    tiles.length
      ? h(
          "div",
          { class: `mv-grid${large ? " has-spot" : ""}`, style: `--mv-side:${side}` },
          tiles.map((tile) =>
            h(Pane, {
              key: tile.id,
              tile,
              api,
              loadHls,
              loud: tile.id === heard,
              muted: level.muted,
              volume: level.volume,
              held: heldFor(tile.id),
              spot: tile.id === large,
              act,
              register: (id, pane) =>
                pane ? panes.current.set(id, pane) : panes.current.delete(id)
            })
          ),
          tiles.length === 1 &&
            !large &&
            h(
              "div",
              { class: "mv-pane mv-empty" },
              h("button", { type: "button", onClick: add }, "Add a stream")
            )
        )
      : h(
          "div",
          { class: "mv-empty is-alone" },
          h("b", null, "Watch games side by side"),
          h(
            "p",
            null,
            `Pick up to ${limit} live streams from your addons. One plays with sound; select another to switch. One Live TV channel can join from its player’s More menu.`
          ),
          h("button", { type: "button", onClick: add }, "Add a stream")
        ),
    h(
      "div",
      { class: "lpl-top" },
      h(Control, { icon: "back", label: "Back", onClick: back }),
      h("b", null, "Multiview"),
      h("span", { class: "lpl-gap" }),
      tiles.length > 0 && [
        room &&
          h(Control, {
            key: "add",
            icon: "multiview",
            label: "Add a stream",
            text: "Add",
            onClick: add
          }),
        h(Control, {
          key: "mute",
          icon: level.muted ? "soundOff" : "sound",
          label: level.muted ? "Unmute" : "Mute",
          onClick: actions.mute
        }),
        h("input", {
          key: "volume",
          type: "range",
          class: "lpl-volume",
          min: 0,
          max: 1,
          step: 0.05,
          value: level.muted ? 0 : level.volume,
          "aria-label": "Volume",
          onInput: (e) => {
            const volume = Number(e.currentTarget.value);
            setSound({ volume, muted: volume === 0 });
          },
          onChange: (e) => e.currentTarget.blur()
        })
      ],
      document.fullscreenEnabled &&
        h(Control, {
          icon: full ? "unfull" : "full",
          label: full ? "Exit full screen" : "Full screen",
          onClick: actions.fullscreen
        })
    ),
    notice && h("p", { class: "lpl-notice", role: "status" }, notice),
    choosing &&
      h(Picker, {
        sources,
        taken: new Set(tiles.map((t) => t.id)),
        pick: actions.pick,
        close: () => setChoosing(""),
        backRef: pickerBack
      })
  );
}
