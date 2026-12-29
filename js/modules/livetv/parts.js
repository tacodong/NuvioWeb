// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
import { h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { cachedLogo, loadLogo } from "./logos.js";
import { Icon } from "./icons.js";
import { chunks, normalizeGuide } from "./epg.js";

export const RECENT = "@recent";
export const FAVORITES = "@favorites";
export const EMPTY = {
  [RECENT]: "Channels you watch appear here.",
  [FAVORITES]:
    "Star a channel to add it. Favourites from other devices appear once you open their group here."
};

export function count(group) {
  const n = group.channelCount;
  return Number.isFinite(n) ? `${n.toLocaleString()} ${n === 1 ? "channel" : "channels"}` : "";
}

function initials(channel) {
  const words = String(channel.name || "")
    .replace(/^[A-Z]{2,3}\s*[:|]\s*/, "")
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean);
  const text = words.length > 1 ? words.map((w) => w[0]).join("") : words[0] || "TV";
  return text.slice(0, 3).toUpperCase();
}

export function Logo({ channel, wide }) {
  const path = channel.logo;
  const [src, setSrc] = useState(() => (path ? cachedLogo(path) : null));
  const ref = useRef(null);
  useEffect(() => {
    if (!path || src !== undefined) return;
    let active = true;
    const node = ref.current;
    const start = () => loadLogo(path).then((url) => active && setSrc(url));
    if (typeof IntersectionObserver !== "function") {
      start();
      return () => (active = false);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        start();
      },
      { rootMargin: "300px" }
    );
    observer.observe(node);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [path]);
  return h(
    "span",
    { ref, class: `ltv-logo${wide ? " ltv-logo-tall" : ""}` },
    src ? h("img", { src, alt: "" }) : h("b", null, initials(channel))
  );
}

export function Bar({ value }) {
  return h(
    "span",
    { class: "ltv-bar" },
    h("i", { style: { width: `${Math.round(value * 100)}%` } })
  );
}

export function IconButton({ icon, label, onClick, pressed }) {
  return h(
    "button",
    {
      type: "button",
      class: "ltv-iconbtn",
      "aria-label": label,
      title: label,
      "aria-pressed": pressed,
      onClick
    },
    h(Icon, { name: icon, size: 20 })
  );
}

/**
 * Channels of a real group, a search, or one of the virtual groups. A new `lineup` number loads the
 * same list again, without clearing it meanwhile.
 */
export function useChannels(api, groupId, query, virtual, lineup, emptyText = "") {
  const [state, setState] = useState({ rows: [], status: "", error: "" });
  const virtualKey = virtual && virtual.map((c) => `${c.id}${c.name}`).join(",");
  const listed = useRef("");
  useEffect(() => {
    if (virtual) {
      listed.current = "";
      setState({ rows: virtual, status: virtual.length ? "" : emptyText, error: "" });
      return;
    }
    if (!groupId && !query) return;
    let active = true;
    const key = query ? `?${query}` : groupId;
    if (listed.current !== key)
      setState({ rows: [], status: query ? "Searching…" : "Loading channels…", error: "" });
    const timer = setTimeout(
      () =>
        api
          .channels(query ? "" : groupId, query)
          .then((rows) => {
            if (!active) return;
            listed.current = key;
            setState({
              rows,
              status: rows.length
                ? ""
                : query
                  ? "No matching channels."
                  : "No channels in this group.",
              error: ""
            });
          })
          .catch((e) => active && setState({ rows: [], status: "", error: e.message })),
      query ? 300 : 0
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [groupId, query, virtualKey, lineup]);
  return state;
}

/**
 * Guide rows for the given channels in one window. Rows already loaded for the window are kept as
 * the list grows; when the window moves, the old rows stay until the new ones arrive.
 * `loaded` holds the channels answered for the current window.
 */
export function useGuide(api, channels, from, to) {
  const store = useRef(null);
  if (!store.current) store.current = { win: "", asked: new Set(), loaded: new Set(), rows: {} };
  const [, redraw] = useState(0);
  const alive = useRef(true);
  useEffect(() => () => (alive.current = false), []);
  const ids = channels.filter((c) => c.hasGuide !== false).map((c) => c.id);
  const win = `${from}:${to}`;
  useEffect(() => {
    const s = store.current;
    if (s.win !== win) Object.assign(s, { win, asked: new Set(), loaded: new Set() });
    const missing = ids.filter((id) => !s.asked.has(id));
    if (!missing.length) return;
    missing.forEach((id) => s.asked.add(id));
    for (const part of chunks(missing)) {
      const done = (raw) => {
        if (!alive.current || s.win !== win) return;
        const rows = normalizeGuide(raw);
        s.rows = { ...s.rows, ...Object.fromEntries(part.map((id) => [id, rows[id] || []])) };
        s.loaded = new Set([...s.loaded, ...part]);
        redraw((n) => n + 1);
      };
      api.guide(part, from, to).then(done, () => done({}));
    }
  }, [`${win}:${ids.join(",")}`]);
  return {
    guide: store.current.rows,
    loaded: store.current.win === win ? store.current.loaded : new Set()
  };
}

/** Re-renders every 30 s so progress bars and the now-line move. */
export function useNow() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
