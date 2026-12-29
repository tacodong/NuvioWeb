// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
// Pieces shared by the Modern TV Guide and Channels pages: top bar, group list, menus and tags.
import { Component, h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { Icon, groupIcon } from "./icons.js";
import { HOUR, clock, dayLabel, dayStart, normalizeGuide, nowNext, titleMarks } from "./epg.js";
import { useNow } from "./parts.js";

/** Skips a redraw when every prop is the same object as before. */
export function memo(render) {
  return class Memo extends Component {
    shouldComponentUpdate(next) {
      const keys = Object.keys(next);
      return (
        keys.length !== Object.keys(this.props).length ||
        keys.some((k) => next[k] !== this.props[k])
      );
    }
    render(props) {
      return h(render, props);
    }
  };
}

export function Tag({ kind, children }) {
  return h("span", { class: `mtv-tag${kind ? ` mtv-tag-${kind}` : ""}` }, children);
}

export function RoundButton({ icon, label, onClick, pressed, wide }) {
  return h(
    "button",
    {
      type: "button",
      class: `mtv-round${wide ? " mtv-wide" : ""}`,
      "aria-label": label,
      title: label,
      "aria-pressed": pressed,
      onClick
    },
    h(Icon, { name: icon, size: 20 })
  );
}

export function Pill({ icon, children, onClick, primary }) {
  return h(
    "button",
    { type: "button", class: `mtv-pill${primary ? " is-on" : ""}`, onClick },
    icon && h(Icon, { name: icon, size: 18 }),
    h("span", null, children)
  );
}

function PlaylistPill({ sources, source, setSource, disabled }) {
  if (sources.length < 2) return null;
  const current = sources.find((s) => s.id === source);
  return h(
    "label",
    { class: "mtv-pill mtv-playlist" },
    h("span", null, current?.label || current?.name || "Playlist"),
    h(Icon, { name: "down", size: 16 }),
    h(
      "select",
      {
        "aria-label": "Playlist",
        disabled,
        onChange: (e) => setSource(e.currentTarget.value)
      },
      sources.map((s) =>
        h("option", { key: s.id, value: s.id, selected: s.id === source }, s.label || s.name)
      )
    )
  );
}

function Clock() {
  const now = useNow();
  const day = new Date(now).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric"
  });
  return h("span", { class: "mtv-clock" }, h("span", null, `${day} · `), clock(now));
}

/** Guide and Channels, search and tools, then the page's own controls. */
export function TopBar({ guide, nav, catalog, playing, controls }) {
  const [tools, setTools] = useState(false);
  const tab = (icon, label, on, go) =>
    h(
      "button",
      { type: "button", class: "mtv-tab", "aria-current": on ? "page" : undefined, onClick: go },
      h(Icon, { name: icon, size: 20 }),
      h("span", null, label)
    );
  const items = [
    nav.openPlaylists && { icon: "list", label: "Playlists", go: nav.openPlaylists },
    { icon: "trophy", label: "Sports", go: nav.openSports },
    { icon: "refresh", label: "Refresh", go: nav.reload }
  ].filter(Boolean);
  return h(
    "header",
    { class: "mtv-top" },
    h("h1", { class: "mtv-sr" }, guide ? "TV Guide" : "Live TV"),
    nav.back && h(RoundButton, { icon: "back", label: "Back", onClick: nav.back }),
    tab("calendar", "Guide", guide, nav.openGuide),
    tab("tv", "Channels", !guide, nav.openChannels),
    h(RoundButton, {
      icon: catalog.searching ? "close" : "search",
      label: catalog.searching ? "Close search" : "Search channels",
      pressed: catalog.searching,
      onClick: () => catalog.setSearching(!catalog.searching)
    }),
    h(RoundButton, { icon: "tune", label: "Tools", onClick: () => setTools(true) }),
    h(Clock, null),
    h(
      "div",
      { class: "mtv-controls" },
      h(PlaylistPill, { ...catalog, disabled: playing }),
      controls
    ),
    tools &&
      h(
        Dialog,
        {
          title: "Live TV",
          subtitle: "Tools",
          close: () => setTools(false),
          bindBack: nav.bindBack
        },
        items.map((i) =>
          h(MenuItem, {
            key: i.label,
            icon: i.icon,
            label: i.label,
            onClick: () => {
              setTools(false);
              i.go();
            }
          })
        )
      )
  );
}

/** The groups of the picked playlist, with the channel search on top. */
export function Groups({ catalog, className = "", onHide }) {
  const { groups, group, selectGroup, searching, setSearching, query, setQuery } = catalog;
  const list = useRef(null);
  const input = useRef(null);
  const selected = searching && query.trim() ? null : group?.id;
  useEffect(() => {
    if (searching) input.current?.focus();
  }, [searching]);
  // Keep the selected group in view inside the list's own scroll area, not the page.
  useEffect(() => {
    const box = list.current;
    const item = box?.querySelector('[aria-current="true"]');
    if (!item) return;
    const across = box.scrollWidth > box.clientWidth + 1;
    const [start, size, view, pos] = across
      ? [item.offsetLeft, item.offsetWidth, box.clientWidth, "scrollLeft"]
      : [item.offsetTop, item.offsetHeight, box.clientHeight, "scrollTop"];
    if (start < box[pos] || start + size > box[pos] + view)
      box[pos] = Math.max(0, start - (view - size) / 2);
  }, [selected, groups.length]);
  return h(
    "div",
    { class: `mtv-groups ${className}${searching ? " is-searching" : ""}` },
    h(
      "div",
      { class: "mtv-grouphead" },
      h(
        "label",
        { class: "mtv-search" },
        h(Icon, { name: "search", size: 20 }),
        h("input", {
          ref: input,
          type: "search",
          placeholder: "Search channels",
          "aria-label": "Search channels",
          value: query,
          onFocus: () => setSearching(true),
          onInput: (e) => setQuery(e.currentTarget.value),
          onKeyDown: (e) => {
            if (e.key !== "Escape") return;
            e.stopPropagation();
            setSearching(false);
            e.currentTarget.blur();
          }
        })
      ),
      onHide && h(RoundButton, { icon: "guide", label: "Hide groups", onClick: onHide, wide: true })
    ),
    h(
      "nav",
      { ref: list, class: "mtv-grouplist", "aria-label": "Channel groups" },
      groups.map((g) =>
        h(
          "button",
          {
            type: "button",
            key: g.id,
            class: "mtv-group",
            "aria-current": g.id === selected,
            onClick: () => {
              setSearching(false);
              selectGroup(g.id);
            }
          },
          h(
            "span",
            { class: g.id === "@favorites" ? "mtv-gicon is-star" : "mtv-gicon" },
            h(Icon, { name: groupIcon(g), size: 21, fill: g.id === "@favorites" })
          ),
          h("b", null, g.label || g.name),
          Number.isFinite(g.channelCount) && h("small", null, g.channelCount.toLocaleString())
        )
      )
    )
  );
}

/** Loads the next rows when it comes into view; a plain button where that is not supported. */
export function More({ onMore }) {
  const ref = useRef(null);
  const latest = useRef(onMore);
  latest.current = onMore;
  useEffect(() => {
    if (typeof IntersectionObserver !== "function") return;
    const seen = new IntersectionObserver(
      (entries) => entries.some((e) => e.isIntersecting) && latest.current(),
      { rootMargin: "400px" }
    );
    seen.observe(ref.current);
    return () => seen.disconnect();
  }, []);
  return h(
    "button",
    { ref, type: "button", class: "mtv-pill mtv-more", onClick: onMore },
    "Show more channels"
  );
}

export function MenuItem({ icon, label, hint, onClick, current }) {
  return h(
    "button",
    { type: "button", class: "mtv-item", "aria-current": current, onClick },
    icon && h(Icon, { name: icon, size: 20 }),
    h("span", null, h("b", null, label), hint && h("small", null, hint))
  );
}

/** A panel over the page. Escape, Back and a click outside close it; focus returns afterwards. */
/** `actions` stay in view under the text, which scrolls when the window is short. */
export function Dialog({ title, subtitle, close, bindBack, actions, children }) {
  const panel = useRef(null);
  const latest = useRef(close);
  latest.current = close;
  useEffect(() => {
    const before = document.activeElement;
    bindBack(() => latest.current());
    (
      panel.current.querySelector('.mtv-dialogbody [aria-current="true"]') ||
      panel.current.querySelector(".mtv-dialogbody button") ||
      panel.current.querySelector(".mtv-actions button") ||
      panel.current.querySelector("button")
    )?.focus();
    return () => {
      bindBack(null);
      if (before?.isConnected) before.focus({ preventScroll: true });
    };
  }, []);
  const trap = (e) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      e.preventDefault();
      close();
    } else if (e.key === "Tab") {
      const nodes = [...panel.current.querySelectorAll("button")];
      const end = e.shiftKey ? nodes[0] : nodes[nodes.length - 1];
      if (document.activeElement !== end) return;
      e.preventDefault();
      (e.shiftKey ? nodes[nodes.length - 1] : nodes[0]).focus();
    }
  };
  return h(
    "div",
    { class: "mtv-veil", onClick: (e) => e.target === e.currentTarget && close(), onKeyDown: trap },
    h(
      "div",
      {
        ref: panel,
        class: "mtv-dialog",
        role: "dialog",
        "aria-modal": "true",
        "aria-label": title
      },
      h(
        "header",
        null,
        h("div", null, h("h2", null, title), subtitle && h("p", null, subtitle)),
        h(RoundButton, { icon: "close", label: "Close", onClick: close })
      ),
      h("div", { class: "mtv-dialogbody" }, children),
      actions && h("div", { class: "mtv-actions" }, actions)
    )
  );
}

export const pastLabel = (channel) => {
  const n = Math.min(14, channel.catchupDays);
  return `Past shows · ${n} ${n === 1 ? "day" : "days"}`;
};

function PastShows({ api, channel, tune, close, bindBack }) {
  const now = useNow();
  const [day, setDay] = useState(() => dayStart(Date.now()));
  const [picking, setPicking] = useState(false);
  const [shows, setShows] = useState(null);
  useEffect(() => {
    let active = true;
    setShows(null);
    const end = Math.min(dayStart(day, 1), Date.now());
    const parts = [];
    for (let t = day; t < end; t += 12 * HOUR)
      parts.push(api.guide([channel.id], t, Math.min(end, t + 12 * HOUR)));
    Promise.all(parts).then(
      (all) => {
        if (!active) return;
        const seen = new Map();
        for (const raw of all)
          for (const p of normalizeGuide(raw)[channel.id] || []) if (p.catchup) seen.set(p.id, p);
        setShows([...seen.values()].sort((a, b) => b.start - a.start));
      },
      () => active && setShows([])
    );
    return () => (active = false);
  }, [day]);
  const days = Array.from({ length: Math.min(14, channel.catchupDays) + 1 }, (_, i) =>
    dayStart(now, -i)
  );
  const body = picking
    ? days.map((d) =>
        h(MenuItem, {
          key: d,
          label: dayLabel(d, now),
          current: d === day,
          onClick: () => {
            setDay(d);
            setPicking(false);
          }
        })
      )
    : [
        h(MenuItem, {
          key: "day",
          icon: "calendar",
          label: dayLabel(day, now),
          hint: "Choose another day",
          onClick: () => setPicking(true)
        }),
        !shows && h("p", { key: "wait" }, "Loading past shows…"),
        shows && !shows.length && h("p", { key: "none" }, "Nothing to replay on this day."),
        ...(shows || []).map((p) =>
          h(MenuItem, {
            key: p.id,
            icon: "replay",
            label: titleMarks(p).title,
            hint: `${clock(p.start)} – ${clock(p.end)}`,
            onClick: () => {
              close();
              tune(channel, p.id);
            }
          })
        )
      ];
  return h(
    Dialog,
    { title: pastLabel(channel), subtitle: channel.name, close, bindBack },
    h("div", { key: picking ? "days" : "shows" }, body)
  );
}

/** What can be done with a channel; `past` opens straight on its archive. */
export function ChannelMenu({ api, channel, past, programmes, catalog, tune, close, bindBack }) {
  const [archive, setArchive] = useState(!!past);
  if (archive) return h(PastShows, { key: "past", api, channel, tune, close, bindBack });
  const { now } = nowNext(programmes);
  const favorite = catalog.favorites.has(channel.id);
  const run = (fn) => () => {
    close();
    fn();
  };
  return h(
    Dialog,
    { key: "menu", title: channel.name, subtitle: now && titleMarks(now).title, close, bindBack },
    h(MenuItem, { icon: "play", label: "Watch", onClick: run(() => tune(channel)) }),
    now?.catchup &&
      h(MenuItem, {
        icon: "replay",
        label: "Start over",
        hint: titleMarks(now).title,
        onClick: run(() => tune(channel, now.id))
      }),
    h(MenuItem, {
      icon: "star",
      label: favorite ? "Remove from favorites" : "Add to favorites",
      onClick: run(() => catalog.toggleFavorite(channel))
    }),
    channel.catchupDays > 0 &&
      h(MenuItem, {
        icon: "history",
        label: pastLabel(channel),
        onClick: () => setArchive(true)
      })
  );
}
