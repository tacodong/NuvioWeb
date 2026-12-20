// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
import { h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { cachedLogo, loadLogo } from "./logos.js";
import { Icon, groupIcon } from "./icons.js";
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

export function SourcePill({ sources, source, setSource, groups, disabled }) {
  const current = sources.find((s) => s.id === source);
  const n = groups.filter((g) => !g.id.startsWith("@")).length;
  return h(
    "label",
    { class: "ltv-pill" },
    h(Icon, { name: "list", size: 18 }),
    h("b", null, current?.label || current?.name || "Playlist"),
    h("small", null, `${n} ${n === 1 ? "group" : "groups"}`),
    h(Icon, { name: "down", size: 16 }),
    h(
      "select",
      {
        "aria-label": "Playlist",
        disabled: disabled || sources.length < 2,
        onChange: (e) => setSource(e.currentTarget.value)
      },
      sources.map((s) =>
        h("option", { key: s.id, value: s.id, selected: s.id === source }, s.label || s.name)
      )
    )
  );
}

export function GroupRail({ groups, selected, select, compact }) {
  const ref = useRef(null);
  // Keep the selected group in view inside the rail's own scroll area (not the page).
  useEffect(() => {
    const rail = ref.current;
    const item = rail && rail.querySelector('[aria-current="true"]');
    if (!item) return;
    const horizontal = rail.scrollWidth > rail.clientWidth + 1;
    const [start, size, view, pos] = horizontal
      ? [item.offsetLeft, item.offsetWidth, rail.clientWidth, "scrollLeft"]
      : [item.offsetTop, item.offsetHeight, rail.clientHeight, "scrollTop"];
    if (start < rail[pos] || start + size > rail[pos] + view)
      rail[pos] = Math.max(0, start - (view - size) / 2);
  }, [selected, groups.length]);
  return h(
    "nav",
    {
      ref,
      class: `ltv-rail${compact ? " ltv-rail-compact" : ""}`,
      "aria-label": "Channel groups"
    },
    groups.map((g) =>
      h(
        "button",
        {
          type: "button",
          key: g.id,
          class: "ltv-group",
          "aria-current": g.id === selected,
          onClick: () => select(g.id)
        },
        h("span", { class: "ltv-gicon" }, h(Icon, { name: groupIcon(g), size: compact ? 15 : 17 })),
        h(
          "span",
          { class: "ltv-gtext" },
          h("b", null, g.label || g.name),
          h("small", null, count(g))
        )
      )
    )
  );
}

/** Channels of a real group, a search, or one of the local virtual groups. */
export function useChannels(api, groupId, query, virtual, remember, emptyText = "") {
  const [state, setState] = useState({ rows: [], status: "", error: "" });
  const virtualKey = virtual && virtual.map((c) => c.id).join(",");
  useEffect(() => {
    if (virtual) {
      setState({ rows: virtual, status: virtual.length ? "" : emptyText, error: "" });
      return;
    }
    if (!groupId && !query) return;
    let active = true;
    setState({ rows: [], status: query ? "Searching…" : "Loading channels…", error: "" });
    const timer = setTimeout(
      () =>
        api
          .channels(query ? "" : groupId, query)
          .then((rows) => {
            if (!active) return;
            remember(rows);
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
  }, [groupId, query, virtualKey]);
  return state;
}

/** Guide rows for the given channels in one window; channels without a guide are skipped. */
export function useGuide(api, channels, from, to) {
  const [guide, setGuide] = useState({});
  const ids = channels.filter((c) => c.hasGuide !== false).map((c) => c.id);
  const key = `${from}:${to}:${ids.join(",")}`;
  useEffect(() => {
    if (!ids.length) return;
    let active = true;
    Promise.all(chunks(ids).map((part) => api.guide(part, from, to)))
      .then((parts) => active && setGuide(normalizeGuide(Object.assign({}, ...parts))))
      .catch(() => active && setGuide({}));
    return () => {
      active = false;
    };
  }, [key]);
  return guide;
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
