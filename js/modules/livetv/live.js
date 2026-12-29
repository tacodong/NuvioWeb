// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
// Full-screen live TV, after Nuvio+IPTV's ModernPlayBar: the picture, a bar that hides itself, the
// channel list and More. It has channel buttons, volume and full screen for a mouse and for touch.
import { h } from "preact";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { createLivePlayback } from "./livePlayback.js";
import {
  DIGIT_WAIT,
  ZAP_WAIT,
  addDigit,
  byNumber,
  liveKey,
  qualityTag,
  zapTarget
} from "./liveKeys.js";
import { clock, guideWindow, minutesLeft, nowNext, progress, titleMarks } from "./epg.js";
import { Bar, Logo, useChannels, useGuide, useNow } from "./parts.js";
import { MenuItem, RoundButton, Tag, memo } from "./modern.js";
import { Icon } from "./icons.js";

const BAR_STAYS = 5000;
const NOTICE_STAYS = 3500;
const LIST_STEP = 40;
const SLEEP = [0, 15, 30, 45, 60, 90, 120];
const QUIET = { status: "loading", error: "", audio: [], captions: [] };
/** Sound carries over from one channel, and one visit, to the next. */
export const sound = { volume: 1, muted: false };

/** One bar control. The bar keeps the focus only for the keyboard: a click must not swallow keys. */
export function Control({ icon, label, text, onClick, pressed, className = "" }) {
  return h(
    "button",
    {
      type: "button",
      class: `lpl-btn ${className}`,
      "aria-label": label,
      title: label,
      "aria-pressed": pressed,
      onClick: (e) => {
        if (e.detail > 0) e.currentTarget.blur();
        onClick(e);
      }
    },
    icon && h(Icon, { name: icon, size: 20, fill: icon === "star" && pressed }),
    text && h("span", null, text)
  );
}

export function Panel({ title, close, back, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const node = ref.current;
    (
      node.querySelector('.lpl-scroll [aria-current="true"]') ||
      node.querySelector(".lpl-scroll button")
    )?.focus({ preventScroll: true });
  }, []);
  return h(
    "section",
    { ref, class: "lpl-panel", role: "dialog", "aria-modal": "true", "aria-label": title },
    h(
      "header",
      null,
      back && h(RoundButton, { icon: "back", label: "Back", onClick: back }),
      h("h2", null, title),
      h(RoundButton, { icon: "close", label: "Close", onClick: close })
    ),
    children
  );
}

const ListRow = memo(function ListRow({ channel, programmes, now, current, act }) {
  const { now: show } = nowNext(programmes, now);
  return h(
    "button",
    {
      type: "button",
      class: "lpl-row",
      "aria-current": current ? "true" : undefined,
      onClick: () => act.current(channel)
    },
    h(Logo, { channel }),
    h(
      "span",
      null,
      h("b", null, channel.number != null && `${channel.number} · `, channel.name),
      h("small", null, show ? titleMarks(show).title : "No program information"),
      show && h(Bar, { value: progress(show, now) })
    ),
    current && h("em", null, "PLAYING")
  );
});

/** The channels of one group over the picture. Only the rows around the current one are drawn. */
function ChannelList({ api, zone, channel, groups, sources, lists, now, pick, close }) {
  const [groupId, setGroupId] = useState("");
  const loaded = useChannels(api, groupId, "", groupId ? lists[groupId] : zone.rows, 0);
  const { rows } = loaded;
  const at = Math.max(
    0,
    rows.findIndex((c) => c.id === channel.id)
  );
  const [span, setSpan] = useState([0, 0]);
  const from = Math.max(0, at - 8 - span[0]);
  const shown = rows.slice(from, at + LIST_STEP + span[1]);
  const { from: start, to } = guideWindow(now, { back: 1, hours: 4 });
  const { guide } = useGuide(api, shown, start, to);
  const scroll = useRef(null);
  const name = groupId ? groups.find((g) => g.id === groupId)?.name : zone.name;
  useEffect(() => {
    const row = scroll.current?.querySelector('[aria-current="true"]');
    scroll.current.scrollTop = row ? row.offsetTop - scroll.current.clientHeight / 3 : 0;
    // The group box keeps the focus while its groups are tried one after another.
    if (document.activeElement?.tagName !== "SELECT")
      (row || scroll.current.querySelector("button"))?.focus({ preventScroll: true });
  }, [groupId, rows.length > 0]);
  const act = useRef(null);
  act.current = (c) => pick(c, { name, rows });
  const option = (g) => h("option", { key: g.id, value: g.id }, g.label || g.name);
  return h(
    Panel,
    { title: "Channels", close },
    groups.length > 0 &&
      h(
        "label",
        { class: "lpl-group" },
        h("span", null, name || "This channel"),
        h("small", null, rows.length ? rows.length.toLocaleString() : ""),
        h(Icon, { name: "down", size: 16 }),
        h(
          "select",
          {
            "aria-label": "Channel group",
            value: groupId,
            onChange: (e) => {
              setSpan([0, 0]);
              setGroupId(e.currentTarget.value);
            }
          },
          h("option", { value: "" }, zone.name || "This channel"),
          groups.filter((g) => !g.sourceId).map(option),
          sources.map((s) =>
            h(
              "optgroup",
              { key: s.id, label: s.label || s.name },
              groups.filter((g) => g.sourceId === s.id).map(option)
            )
          )
        )
      ),
    h(
      "div",
      { class: "lpl-scroll", ref: scroll },
      (loaded.status || loaded.error) && h("p", null, loaded.error || loaded.status),
      from > 0 &&
        h(MenuItem, {
          label: "Show earlier channels",
          onClick: () => setSpan([span[0] + LIST_STEP, span[1]])
        }),
      shown.map((c) =>
        h(ListRow, {
          key: c.id,
          channel: c,
          programmes: guide[c.id],
          now,
          current: c.id === channel.id,
          act
        })
      ),
      from + shown.length < rows.length &&
        h(MenuItem, {
          label: "Show more channels",
          onClick: () => setSpan([span[0], span[1] + LIST_STEP])
        })
    )
  );
}

export function LivePlayer({
  api,
  loadHls,
  channel: first,
  returnTo,
  list,
  groups,
  sources,
  lists,
  favorites,
  toggleFavorite,
  backRef,
  onWatched,
  close,
  openGuide,
  guideLabel,
  openPlayer,
  toMultiview
}) {
  const [channel, setChannel] = useState(first);
  const [zone, setZone] = useState(list);
  const [last, setLast] = useState(null);
  const [play, setPlay] = useState(QUIET);
  const [level, setLevel] = useState(() => ({ ...sound }));
  const [bar, setBar] = useState("banner");
  const [panel, setPanel] = useState("");
  const [digits, setDigits] = useState("");
  const [notice, setNotice] = useState("");
  const [sleepAt, setSleepAt] = useState(0);
  const [full, setFull] = useState(false);
  const root = useRef(null);
  const video = useRef(null);
  const playback = useRef(null);
  const opened = useRef(first);
  const watched = useRef("");
  const timers = useRef({});
  const now = useNow();
  const { from, to } = guideWindow(now, { back: 1, hours: 4 });
  const here = useMemo(() => [channel], [channel.id]);
  const { guide } = useGuide(api, here, from, to);
  const { now: show, next } = nowNext(guide[channel.id], now);
  const marks = show && titleMarks(show);

  const later = (name, wait, fn) => {
    clearTimeout(timers.current[name]);
    timers.current[name] = setTimeout(fn, wait);
  };
  /** "bar" has the controls; "banner" only says what is on. */
  function reveal(kind) {
    setBar((old) => (kind === "banner" && old === "bar" ? old : kind));
    later("bar", BAR_STAYS, () => {
      // A bar in use by the keyboard stays until it is left.
      if (root.current?.querySelector(".lpl-bar :focus-visible")) reveal("bar");
      else setBar("");
    });
  }
  function say(text) {
    setNotice(text);
    later("notice", NOTICE_STAYS, () => setNotice(""));
  }
  function tune(target, wait = 0, rows) {
    if (rows) setZone(rows);
    setChannel(target);
    reveal("banner");
    // Going back to where it was before the last press leaves that stream alone.
    later("tune", wait, () => {
      if (opened.current.id === target.id) return;
      setLast(opened.current);
      opened.current = target;
      playback.current.tune(target);
    });
  }
  function zap(step) {
    const target = zapTarget(zone.rows, channel.id, step);
    if (target) tune(target, ZAP_WAIT);
    else say("No other channels in this list. Open Channels to pick another group.");
  }
  async function commit(typed) {
    clearTimeout(timers.current.digits);
    setDigits("");
    let found = byNumber(zone.rows, typed);
    if (!found) {
      const rows = await api.channelsNumbered(Number(typed)).catch(() => []);
      found = byNumber(rows, typed);
    }
    if (!playback.current) return;
    if (!found) say(`No channel ${typed}`);
    else if (found.id !== channel.id) tune(found);
  }
  function setSound(patch) {
    Object.assign(sound, patch);
    video.current.volume = sound.volume;
    video.current.muted = sound.muted;
    setLevel({ ...sound });
  }
  function fullscreen() {
    const node = root.current;
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (node.requestFullscreen) node.requestFullscreen().catch(() => {});
    else video.current.webkitEnterFullscreen?.();
  }
  function moveInBar(step) {
    const all = [...root.current.querySelectorAll(".lpl-controls button")].filter(
      (b) => b.offsetWidth
    );
    all[all.indexOf(document.activeElement) + step]?.focus();
  }
  const actions = {
    ignore() {},
    close,
    closePanel: () => setPanel(""),
    next: () => zap(1),
    previous: () => zap(-1),
    last: () => (last ? tune(last) : say("No previous channel yet")),
    channels: () => setPanel("channels"),
    banner: () => reveal("banner"),
    bar: () => reveal("bar"),
    pause: () => {
      playback.current.togglePause();
      reveal("bar");
    },
    mute: () => {
      setSound({ muted: !sound.muted });
      say(sound.muted ? "Muted" : "Sound on");
    },
    fullscreen,
    guide: openGuide,
    left: () => moveInBar(-1),
    right: () => moveInBar(1),
    clearDigits: () => {
      clearTimeout(timers.current.digits);
      setDigits("");
    },
    commitDigits: () => void commit(digits)
  };
  const latest = useRef(null);
  latest.current = { actions, panel, digits, commit, channel };

  useEffect(() => {
    const node = video.current;
    node.volume = sound.volume;
    node.muted = sound.muted;
    playback.current = createLivePlayback({
      video: node,
      playback: (c) => api.playback(c.id),
      loadHls,
      change: (patch) => {
        setPlay((old) => ({ ...old, ...patch }));
        // Channels only passed on the way to another are not "recently watched".
        if (patch.status === "playing" && watched.current !== opened.current.id) {
          watched.current = opened.current.id;
          onWatched(opened.current);
        }
      }
    });
    playback.current.tune(first);
    root.current.focus({ preventScroll: true });
    reveal("banner");
    backRef.current = () => {
      const { panel, digits, actions } = latest.current;
      actions[panel ? "closePanel" : digits ? "clearDigits" : "close"]();
    };
    // Ahead of the app's own handler, which reads Backspace as Back.
    const onKey = (event) => {
      const { panel, digits, actions } = latest.current;
      const { target } = event;
      const action = liveKey({
        key: event.key,
        repeat: event.repeat,
        modified: event.ctrlKey || event.metaKey || event.altKey || event.isComposing,
        typing: /^(INPUT|TEXTAREA|SELECT)$/.test(target?.tagName),
        panel: Boolean(panel),
        digits,
        button: Boolean(target?.closest?.(".lpl-controls button,.lpl-error button"))
      });
      if (!action) {
        if (event.key === "Tab" && !panel) reveal("bar");
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      if (action === "digit") {
        const typed = addDigit(digits, event.key);
        setDigits(typed);
        later("digits", DIGIT_WAIT, () => void latest.current.commit(typed));
      } else actions[action]();
    };
    const onFull = () => setFull(Boolean(document.fullscreenElement));
    // A scroll over the picture must not move the page behind it.
    const onWheel = (e) => !e.target.closest(".lpl-scroll") && e.preventDefault();
    const shell = root.current;
    window.addEventListener("keydown", onKey, true);
    document.addEventListener("fullscreenchange", onFull);
    shell.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.removeEventListener("fullscreenchange", onFull);
      shell.removeEventListener("wheel", onWheel);
      Object.values(timers.current).forEach(clearTimeout);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      playback.current.destroy();
      playback.current = null;
      backRef.current = null;
      requestAnimationFrame(() => returnTo?.isConnected && returnTo.focus({ preventScroll: true }));
    };
  }, []);
  useEffect(() => {
    if (!sleepAt) return;
    const timer = setTimeout(close, sleepAt - Date.now());
    return () => clearTimeout(timer);
  }, [sleepAt]);
  // Closing a panel hands the keys back to the picture.
  useEffect(() => {
    if (!panel) root.current.focus({ preventScroll: true });
  }, [panel]);

  const failed = play.status === "error";
  const canSetVolume = matchMedia("(hover:hover)").matches;
  const canPip = document.pictureInPictureEnabled && !video.current?.disablePictureInPicture;
  const canFull = document.fullscreenEnabled || Boolean(video.current?.webkitEnterFullscreen);
  const starred = favorites.has(channel.id);
  const visible = bar === "bar" || play.paused || play.blocked || failed;
  const tag = qualityTag(play.height, play.fps);
  const captionsOn = play.captions.find((c) => c.on);
  const sleepLeft = sleepAt ? Math.max(1, Math.ceil((sleepAt - now) / 60000)) : 0;
  const choose = (fn) => () => {
    fn();
    setPanel("");
  };

  const panels = {
    channels: () =>
      h(ChannelList, {
        api,
        zone,
        channel,
        groups,
        sources,
        lists,
        now,
        close: actions.closePanel,
        pick: (c, rows) => {
          setPanel("");
          if (c.id !== channel.id) tune(c, 0, rows);
        }
      }),
    more: () => [
      last &&
        h(MenuItem, {
          icon: "history",
          label: "Previous channel",
          hint: last.name,
          onClick: choose(actions.last)
        }),
      play.audio.length > 1 &&
        h(MenuItem, {
          icon: "sound",
          label: "Audio",
          hint: play.audio.find((a) => a.on)?.label,
          onClick: () => setPanel("audio")
        }),
      h(MenuItem, {
        icon: "captions",
        label: "Captions",
        hint: captionsOn?.label || (play.captions.length ? "Off" : "None on this channel"),
        onClick: () => setPanel("captions")
      }),
      h(MenuItem, {
        icon: "star",
        label: starred ? "Remove from favorites" : "Add to favorites",
        onClick: choose(() => toggleFavorite(channel))
      }),
      show?.catchup &&
        h(MenuItem, {
          icon: "replay",
          label: "Watch from the start",
          hint: marks.title,
          onClick: () => openPlayer(channel, show.id)
        }),
      toMultiview &&
        h(MenuItem, {
          icon: "multiview",
          label: "Watch in Multiview",
          hint: "Next to streams from your addons",
          onClick: () => toMultiview(channel)
        }),
      h(MenuItem, {
        icon: "moon",
        label: "Sleep timer",
        hint: sleepLeft ? `${sleepLeft} min left` : "Off",
        onClick: () => setPanel("sleep")
      }),
      h(MenuItem, {
        icon: "refresh",
        label: "Reload stream",
        hint: tag,
        onClick: choose(() => playback.current.retry())
      })
    ],
    audio: () =>
      play.audio.map((a) =>
        h(MenuItem, {
          key: a.id,
          label: a.label,
          current: a.on,
          onClick: choose(() => playback.current.pickAudio(a.id))
        })
      ),
    captions: () =>
      play.captions.length
        ? [{ id: null, label: "Off", on: !captionsOn }, ...play.captions].map((c) =>
            h(MenuItem, {
              key: c.id,
              label: c.label,
              current: c.on,
              onClick: choose(() => playback.current.pickCaptions(c.id))
            })
          )
        : h("p", null, "This channel has no captions right now."),
    sleep: () =>
      SLEEP.map((m) =>
        h(MenuItem, {
          key: m,
          label: m ? `${m} minutes` : "Off",
          onClick: choose(() => {
            setSleepAt(m ? Date.now() + m * 60000 : 0);
            say(m ? `Stops in ${m} minutes` : "Sleep timer off");
          })
        })
      )
  };
  const titles = { more: channel.name, audio: "Audio", captions: "Captions", sleep: "Sleep timer" };

  return h(
    "section",
    {
      ref: root,
      class: `lpl${bar || visible || panel ? "" : " is-quiet"}`,
      tabIndex: -1,
      "aria-label": `Live TV: ${channel.name}`,
      onPointerMove: (e) => e.pointerType !== "touch" && reveal("bar")
    },
    h("video", {
      ref: video,
      playsInline: true,
      "x-webkit-airplay": "allow",
      onClick: () => {
        if (panel) setPanel("");
        else if (bar === "bar" && !canSetVolume) setBar("");
        else reveal("bar");
      },
      onDblClick: fullscreen
    }),
    play.status === "loading" &&
      !play.blocked &&
      h("div", { class: "lpl-ring", role: "status", "aria-label": "Loading" }),
    play.blocked &&
      h(
        "button",
        { type: "button", class: "lpl-start", onClick: () => playback.current.togglePause() },
        h(Icon, { name: "play", size: 34 }),
        "Play"
      ),
    failed &&
      h(
        "div",
        { class: "lpl-error", role: "alert" },
        h("b", null, "This channel isn’t playing"),
        h("p", null, play.error || "Press Up or Down for another channel"),
        h(
          "div",
          null,
          h("button", { type: "button", onClick: () => playback.current.retry() }, "Try again"),
          h(
            "button",
            { type: "button", onClick: () => openPlayer(channel) },
            "Open in the other player"
          )
        )
      ),
    digits &&
      h(
        "div",
        { class: "lpl-digits", role: "status" },
        digits,
        h("small", null, byNumber(zone.rows, digits)?.name)
      ),
    notice && h("p", { class: "lpl-notice", role: "status" }, notice),
    (visible || panel) &&
      h(
        "div",
        { class: "lpl-top" },
        h(Control, { icon: "back", label: "Back", onClick: close }),
        play.paused && h("b", null, "Paused")
      ),
    (bar || visible) &&
      h(
        "div",
        { class: `lpl-bar${visible ? "" : " is-banner"}` },
        h(
          "div",
          { class: "lpl-id" },
          h(Logo, { key: channel.id, channel }),
          h(
            "div",
            null,
            h("b", null, channel.number != null && `${channel.number} · `, channel.name),
            h(
              "p",
              null,
              show
                ? `${marks.title} · ${clock(show.start)} – ${clock(show.end)}`
                : "No program information"
            )
          ),
          h(
            "div",
            { class: "lpl-tags" },
            !play.behind && !failed && h(Tag, { kind: "live" }, "● LIVE"),
            marks?.isNew && h(Tag, { kind: "new" }, "NEW"),
            tag && h(Tag, null, tag),
            h("time", null, clock(now))
          )
        ),
        show &&
          h(
            "div",
            { class: "lpl-line" },
            h(Bar, { value: progress(show, now) }),
            h("small", null, `${minutesLeft(show, now)} min left`)
          ),
        next &&
          h("p", { class: "lpl-next" }, `Up next: ${clock(next.start)} ${titleMarks(next).title}`),
        visible &&
          h(
            "div",
            { class: "lpl-controls" },
            play.behind &&
              h(Control, {
                text: "Go live",
                label: "Go live",
                className: "is-live",
                onClick: () => playback.current.goLive()
              }),
            h(Control, {
              icon: play.paused ? "play" : "pause",
              label: play.paused ? "Play" : "Pause",
              onClick: () => playback.current.togglePause()
            }),
            h(Control, { icon: "up", label: "Channel up", onClick: actions.next }),
            h(Control, { icon: "down", label: "Channel down", onClick: actions.previous }),
            h(Control, {
              icon: guideLabel === "Sports" ? "trophy" : "calendar",
              label: guideLabel,
              text: guideLabel,
              onClick: openGuide
            }),
            h(Control, {
              icon: "list",
              label: "Channels",
              text: "Channels",
              onClick: actions.channels
            }),
            h(Control, {
              icon: "star",
              label: starred ? "Remove from favorites" : "Add to favorites",
              pressed: starred,
              className: "is-extra",
              onClick: () => toggleFavorite(channel)
            }),
            h("span", { class: "lpl-gap" }),
            h(Control, {
              icon: level.muted ? "soundOff" : "sound",
              label: level.muted ? "Unmute" : "Mute",
              onClick: () => setSound({ muted: !sound.muted })
            }),
            canSetVolume &&
              h("input", {
                type: "range",
                class: "lpl-volume is-extra",
                min: 0,
                max: 1,
                step: 0.05,
                value: level.muted ? 0 : level.volume,
                "aria-label": "Volume",
                onInput: (e) =>
                  setSound({
                    volume: Number(e.currentTarget.value),
                    muted: Number(e.currentTarget.value) === 0
                  }),
                onChange: (e) => e.currentTarget.blur()
              }),
            canPip &&
              h(Control, {
                icon: "preview",
                label: "Picture in picture",
                className: "is-extra",
                onClick: () =>
                  (document.pictureInPictureElement
                    ? document.exitPictureInPicture()
                    : video.current.requestPictureInPicture()
                  ).catch(() => {})
              }),
            h(Control, { icon: "more", label: "More", onClick: () => setPanel("more") }),
            canFull &&
              h(Control, {
                icon: full ? "unfull" : "full",
                label: full ? "Exit full screen" : "Full screen",
                onClick: fullscreen
              })
          )
      ),
    panel === "channels"
      ? panels.channels()
      : panel &&
          h(
            Panel,
            {
              key: panel,
              title: titles[panel],
              close: actions.closePanel,
              back: panel !== "more" && (() => setPanel("more"))
            },
            h("div", { class: "lpl-scroll" }, panels[panel]())
          )
  );
}
