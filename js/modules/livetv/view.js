// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
import { Playlists } from "./playlists.js";
import { SportsHub } from "./hub.js";
import { h, render } from "preact";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { createClient } from "./api.js";
import { pushRecent, readRecent } from "./epg.js";
import { FAVORITES, RECENT } from "./parts.js";
import { Home } from "./home.js";
import { TvGuide } from "./tvguide.js";
import { LivePlayer } from "./live.js";
import { Multiview } from "./multiview.js";
import { styles } from "./styles.js";
import { releaseLogos, setLogoClient } from "./logos.js";

const VIEW_KEY = "livetv:view";
/** Settings changed in the desktop app arrive while the page is open. */
const FIRST_CHECK = 8_000;
const CHECK = 60_000;
function remembered() {
  try {
    return JSON.parse(sessionStorage.getItem(VIEW_KEY)) || {};
  } catch {
    return {};
  }
}

const focusable = "button:not(:disabled),a[href],input,select:not(:disabled),textarea,summary";
const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** A guide block can reach far past its row's visible part; steer by the part on screen, if any. */
function visibleRect(node) {
  const rect = node.getBoundingClientRect();
  const pane = node.classList.contains("mtv-cell") && node.closest(".mtv-tracks");
  if (!pane) return rect;
  const view = pane.getBoundingClientRect();
  const left = Math.max(rect.left, view.left);
  const right = Math.min(rect.right, view.right);
  if (right <= left) return rect;
  return {
    left,
    right,
    top: rect.top,
    bottom: rect.bottom,
    width: right - left,
    height: rect.height
  };
}

/** Remote-friendly arrow navigation: focus the nearest control in the pressed direction. */
function moveFocus(event) {
  const dir = directions[event.key];
  const from = event.target;
  if (!dir || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(from.tagName) && (dir[0] || from.tagName !== "INPUT"))
    return;
  const root = event.currentTarget.querySelector('[aria-modal="true"]') || event.currentTarget;
  const a = visibleRect(from);
  const ax = a.left + a.width / 2;
  const ay = a.top + a.height / 2;
  let best = null;
  let bestScore = Infinity;
  for (const node of root.querySelectorAll(focusable)) {
    if (node === from) continue;
    const b = visibleRect(node);
    if (!b.width || !b.height) continue;
    const dx = b.left + b.width / 2 - ax;
    const dy = b.top + b.height / 2 - ay;
    if (dx * dir[0] + dy * dir[1] <= 1) continue;
    // Edge gaps: the distance to travel, and how far the target sits off the line of travel.
    const gap = (lo1, hi1, lo2, hi2) => Math.max(0, lo2 - hi1, lo1 - hi2);
    const along = dir[0]
      ? gap(a.left, a.right, b.left, b.right)
      : gap(a.top, a.bottom, b.top, b.bottom);
    const across = dir[0]
      ? gap(a.top, a.bottom, b.top, b.bottom)
      : gap(a.left, a.right, b.left, b.right);
    const score = along + across * 3 + Math.abs(dir[0] ? dy : dx) * 0.01;
    if (score < bestScore) {
      bestScore = score;
      best = node;
    }
  }
  if (!best) return;
  event.preventDefault();
  best.focus();
  best.scrollIntoView?.({ block: "nearest", inline: "nearest" });
}

function App({
  api,
  signal,
  back,
  play,
  bindBack,
  profile,
  hostNavigation,
  startRoute,
  openSports,
  immersive,
  ...controls
}) {
  const saved = useMemo(remembered, []);
  // The Sports route is its own screen; the Live TV screen only remembers the guide.
  const sportsOnly = startRoute === "sports";
  const [route, setRoute] = useState(
    sportsOnly ? "sports" : saved.route === "guide" ? "guide" : "home"
  );
  const [sources, setSources] = useState([]);
  const [allGroups, setAllGroups] = useState([]);
  const [source, setSource] = useState("");
  const [groupId, setGroupId] = useState(saved.group || "");
  const [recent, setRecent] = useState(() => readRecent(localStorage, profile));
  const [favoriteRows, setFavoriteRows] = useState([]);
  const favorites = useMemo(() => new Set(favoriteRows.map((c) => c.id)), [favoriteRows]);
  const [lineup, setLineup] = useState(0);
  const [status, setStatus] = useState("Loading sources…");
  const [error, setError] = useState("");
  const [playing, setPlaying] = useState(false);
  // The channel being watched, over the page it was picked on.
  const [live, setLive] = useState(null);
  const watching = useRef(false);
  watching.current = Boolean(live);
  const liveBack = useRef(null);
  const [retry, setRetry] = useState(0);
  // Hosts without the playlists API answer 404; they keep the plain "no sources" message.
  const [editable, setEditable] = useState(false);
  const [childBack, setChildBack] = useState(null);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        // Sources can trigger a lineup sync. Wait before requesting groups.
        const rows = await api.sources();
        const canEdit = await api.playlists().then(
          () => true,
          () => false
        );
        const categories = rows.length ? await api.groups() : [];
        if (!active) return;
        setEditable(canEdit);
        setSources(rows);
        setAllGroups(categories);
        const keep = categories.find((g) => g.id === saved.group);
        setSource(keep?.sourceId || rows[0]?.id || "");
        setStatus(rows.length || canEdit ? "" : "No sources available.");
        setError("");
      } catch (e) {
        if (active) {
          setStatus("");
          setError(e.message);
        }
        return;
      }
      api
        .favorites()
        .then((rows) => active && setFavoriteRows(rows))
        .catch(() => {});
    }
    void load();
    return () => {
      active = false;
    };
  }, [retry]);

  useEffect(() => {
    if (sportsOnly) return;
    let active = true;
    let known;
    async function check() {
      if (document.hidden || watching.current) return;
      try {
        const revision = await api.revision();
        if (known !== undefined && revision !== known) {
          const [rows, categories, starred] = await Promise.all([
            api.sources(),
            api.groups(),
            api.favorites()
          ]);
          if (!active || !rows.length) return;
          setStatus("");
          setSources(rows);
          setAllGroups(categories);
          setFavoriteRows(starred);
          setSource((id) => (rows.some((s) => s.id === id) ? id : rows[0].id));
          setLineup((n) => n + 1);
        }
        known = revision;
      } catch {
        // Tried again at the next check.
      }
    }
    void check();
    const first = setTimeout(check, FIRST_CHECK);
    const timer = setInterval(check, CHECK);
    return () => {
      active = false;
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (sportsOnly) return;
    try {
      sessionStorage.setItem(VIEW_KEY, JSON.stringify({ route, group: groupId }));
    } catch {
      // Without session storage the module opens on the home screen.
    }
  }, [route, groupId]);

  useEffect(() => {
    bindBack(
      live
        ? () => liveBack.current?.()
        : childBack || (route !== "home" && !sportsOnly ? () => setRoute("home") : null)
    );
  }, [route, childBack, Boolean(live)]);
  useEffect(() => {
    if (!live) return;
    immersive?.(true);
    return () => immersive?.(false);
  }, [Boolean(live)]);
  useEffect(() => () => bindBack(null), []);

  const virtualGroups = [
    recent.length && { id: RECENT, name: "Recents", channelCount: recent.length },
    favorites.size && { id: FAVORITES, name: "Favorites", channelCount: favorites.size }
  ].filter(Boolean);
  const sourceGroups = allGroups.filter((g) => g.sourceId === source);
  const groups = [...virtualGroups, ...sourceGroups];
  const group = groups.find((g) => g.id === groupId) || groups[0];
  const virtual = group?.id === RECENT ? recent : group?.id === FAVORITES ? favoriteRows : null;

  async function toggleFavorite(channel) {
    const on = !favorites.has(channel.id);
    try {
      await api.favorite(channel.id, on);
      setFavoriteRows((rows) => [
        ...rows.filter((c) => c.id !== channel.id),
        ...(on ? [channel] : [])
      ]);
    } catch (e) {
      setError(e.message);
    }
  }
  /** Live channels open over this page; `list` is what channel up and down move through. */
  function tune(channel, programmeId, list) {
    if (playing || live) return;
    if (programmeId) void openPlayer(channel, programmeId);
    else {
      setError("");
      setLive({
        channel,
        list: list || { name: "", rows: [channel] },
        // Read now: the page behind the player gives up the focus.
        returnTo: document.activeElement
      });
    }
  }
  /** The app's own player: past shows need its seek bar. */
  async function openPlayer(channel, programmeId) {
    setPlaying(true);
    setError("");
    try {
      const url = await api.playback(channel.id, programmeId);
      setRecent(pushRecent(localStorage, profile, channel));
      if (!signal.aborted) await play(url, channel.name);
    } catch (e) {
      if (!signal.aborted) setError(e.message);
    } finally {
      if (!signal.aborted) setPlaying(false);
    }
  }
  const catalog = {
    sources,
    source,
    setSource: (id) => {
      setSource(id);
      setGroupId("");
    },
    groups,
    group,
    selectGroup: setGroupId,
    virtual,
    lineup,
    favorites,
    toggleFavorite,
    searching,
    setSearching: (on) => {
      setSearching(on);
      if (!on) setQuery("");
    },
    query,
    setQuery
  };
  const ready = sources.length > 0;
  const reload = () => {
    setError("");
    setSources([]);
    setStatus("Loading sources…");
    setRetry(retry + 1);
  };
  const empty = editable && !ready && !status && !error;
  const nav = {
    back: hostNavigation ? null : back,
    openGuide: () => setRoute("guide"),
    openChannels: () => setRoute("home"),
    openPlaylists: editable && (() => setRoute("playlists")),
    openSports: openSports || (() => setRoute("sports")),
    reload,
    bindBack: (fn) => setChildBack(() => fn)
  };
  const shared = { api, catalog, nav, tune, playing };
  const page = [
    empty || (route === "playlists" && editable)
      ? h(Playlists, {
          api,
          signal,
          first: empty,
          back: empty
            ? hostNavigation
              ? null
              : back
            : () => {
                setRoute("home");
                reload();
              },
          onSources: () => {
            if (!sportsOnly) setRoute("home");
            reload();
          }
        })
      : route === "sports" && ready
        ? h(SportsHub, {
            api,
            tune,
            playing,
            profile,
            bindBack: (fn) => setChildBack(() => fn),
            watching,
            root: sportsOnly && hostNavigation,
            close: sportsOnly ? back : () => setRoute("home"),
            ...controls
          })
        : route === "guide" && ready
          ? h(TvGuide, shared)
          : error && !ready
            ? h("h1", { class: "ltv-title" }, "Live TV")
            : ready && h(Home, shared),
    (playing || status) &&
      h("p", { role: "status", class: "ltv-toast" }, playing ? "Opening channel…" : status),
    error &&
      h(
        "div",
        { role: "alert", class: ready ? "ltv-alert" : "ltv-alert ltv-alert-page" },
        h("p", null, error),
        h(
          "button",
          {
            type: "button",
            class: "ltv-chip",
            onClick: reload
          },
          ready ? "Reload" : "Reload sources"
        ),
        ready &&
          h("button", { type: "button", class: "ltv-chip", onClick: () => setError("") }, "Dismiss")
      )
  ];
  return h(
    "main",
    { class: hostNavigation ? "ltv has-nav" : "ltv", onKeyDown: moveFocus },
    h("style", null, styles),
    // Kept as it was, so Back returns to the same place at once, but neither painted nor reachable.
    h("div", { class: `ltv-page${live ? " is-behind" : ""}`, inert: Boolean(live) }, ...page),
    live &&
      h(LivePlayer, {
        api,
        loadHls: controls.loadHls,
        ...live,
        groups: [...virtualGroups, ...allGroups],
        sources,
        lists: { [RECENT]: recent, [FAVORITES]: favoriteRows },
        favorites,
        toggleFavorite,
        backRef: liveBack,
        onWatched: (channel) => setRecent(pushRecent(localStorage, profile, channel)),
        close: () => setLive(null),
        openGuide: () => {
          setLive(null);
          if (!sportsOnly) setRoute("guide");
        },
        guideLabel: sportsOnly ? "Sports" : "TV Guide",
        toMultiview:
          controls.toMultiview &&
          ((channel) => {
            setLive(null);
            controls.toMultiview(channel);
          }),
        openPlayer: (channel, programmeId) => {
          setLive(null);
          void openPlayer(channel, programmeId);
        }
      })
  );
}

export function mount(container, { getToken, ...controls }) {
  const controller = new AbortController();
  const { signal } = controller;
  const api = createClient(getToken, signal, { profile: controls.profile });
  setLogoClient(api);
  render(
    controls.startRoute === "multiview"
      ? h(
          "main",
          { class: "ltv", onKeyDown: moveFocus },
          h("style", null, styles),
          h(Multiview, { api, ...controls })
        )
      : h(App, { api, signal, ...controls }),
    container
  );
  return () => {
    controller.abort();
    render(null, container);
    releaseLogos();
  };
}
