// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
// The Modern Channels page: groups, the group's channels, and what the highlighted one shows.
import { h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { Icon } from "./icons.js";
import { clock, guideWindow, minutesLeft, nowNext, progress, titleMarks } from "./epg.js";
import { Bar, EMPTY, Logo, useChannels, useGuide, useNow } from "./parts.js";
import { ChannelMenu, Groups, More, Pill, Tag, TopBar, memo, pastLabel } from "./modern.js";

const PAGE = 60;

const ChannelRow = memo(function ChannelRow({ channel, programmes, now, picked, favorite, act }) {
  const { now: current } = nowNext(programmes, now);
  const marks = current && titleMarks(current);
  return h(
    "div",
    {
      class: `mtv-chan${picked ? " is-picked" : ""}${favorite ? " is-favorite" : ""}`,
      onMouseEnter: () => act.current.pick(channel),
      onContextMenu: (e) => {
        e.preventDefault();
        act.current.menu(channel);
      }
    },
    h(
      "button",
      {
        type: "button",
        class: "mtv-chanbtn",
        onFocus: () => act.current.pick(channel),
        onClick: () => act.current.tune(channel)
      },
      channel.number != null && h("span", { class: "mtv-num" }, channel.number),
      h(Logo, { channel }),
      h(
        "span",
        { class: "mtv-chantext" },
        h(
          "span",
          null,
          h("b", null, channel.name),
          channel.catchupDays > 0 && h(Icon, { name: "history", size: 15 })
        ),
        marks &&
          h(
            "small",
            null,
            h("span", null, marks.title),
            marks.live && h(Tag, { kind: "live" }, "LIVE"),
            marks.isNew && h(Tag, { kind: "new" }, "NEW")
          )
      )
    ),
    h(
      "button",
      {
        type: "button",
        class: "mtv-star",
        "aria-pressed": favorite,
        "aria-label": favorite
          ? `Remove ${channel.name} from favorites`
          : `Add ${channel.name} to favorites`,
        onClick: () => act.current.star(channel)
      },
      h(Icon, { name: "star", size: 20, fill: favorite })
    ),
    h(
      "button",
      {
        type: "button",
        class: "mtv-chanmore",
        "aria-label": `Options for ${channel.name}`,
        onClick: () => act.current.menu(channel)
      },
      h(Icon, { name: "more", size: 20 })
    )
  );
});

function Showing({ programme, now, next, channel }) {
  const marks = titleMarks(programme);
  return h(
    "div",
    { class: `mtv-show${next ? " is-next" : ""}` },
    h(
      "div",
      null,
      h("time", null, clock(programme.start)),
      h(Tag, { kind: next ? "" : "live" }, next ? "NEXT" : "LIVE")
    ),
    h(
      "div",
      null,
      h("b", null, marks.title, " ", marks.isNew && h(Tag, { kind: "new" }, "NEW")),
      h("small", null, next ? programme.subtitle : programme.subtitle || channel.name),
      !next && h(Bar, { value: progress(programme, now) }),
      !next && h("small", null, `${minutesLeft(programme, now)} min left`),
      !next && programme.description && h("p", null, programme.description)
    )
  );
}

function Info({ channel, programmes, now, menu }) {
  if (!channel)
    return h("aside", { class: "mtv-card mtv-info" }, h("b", null, "Pick a channel to watch"));
  const { now: current, next } = nowNext(programmes, now);
  return h(
    "aside",
    { class: "mtv-card mtv-info", "aria-label": "Channel details" },
    h("div", { class: "mtv-art" }, h(Logo, { key: channel.id, channel })),
    h(
      "div",
      { class: "mtv-shows" },
      !current &&
        h("div", null, h("b", null, channel.name), h("small", null, "No guide for this channel")),
      current && h(Showing, { programme: current, now, channel }),
      next && h(Showing, { programme: next, now, channel, next: true })
    ),
    h(
      "footer",
      null,
      channel.catchupDays > 0
        ? h(Pill, { icon: "history", onClick: () => menu(channel, true) }, pastLabel(channel))
        : h(
            "small",
            null,
            globalThis.matchMedia?.("(hover: hover) and (pointer: fine)").matches &&
              "Right-click a channel for options"
          ),
      h(Pill, { icon: "more", onClick: () => menu(channel) }, "Options")
    )
  );
}

export function Home({ api, catalog, nav, tune: open, playing }) {
  const { group, virtual, lineup, favorites, toggleFavorite, searching, query } = catalog;
  const [limit, setLimit] = useState(PAGE);
  const [picked, setPicked] = useState(null);
  const [menu, setMenu] = useState(null);
  const list = useRef(null);
  const now = useNow();
  const q = searching ? query.trim() : "";
  const { rows, status, error } = useChannels(
    api,
    group?.id,
    q,
    q ? null : virtual,
    lineup,
    EMPTY[group?.id]
  );
  useEffect(() => {
    setLimit(PAGE);
    setPicked(null);
    if (list.current) list.current.scrollTop = 0;
  }, [group?.id, q]);
  const shown = rows.slice(0, limit);
  const tune = (c, programmeId) =>
    open(c, programmeId, { name: q ? `“${q}”` : group?.label || group?.name, rows });
  const { from, to } = guideWindow(now, { back: 1, hours: 4 });
  const { guide } = useGuide(api, shown, from, to);
  const channel = rows.find((c) => c.id === picked) || shown[0];
  const openMenu = (c, past = false) => setMenu({ channel: c, past });
  const act = useRef(null);
  act.current = { tune, menu: openMenu, star: toggleFavorite, pick: (c) => setPicked(c.id) };
  return h(
    "div",
    { class: "mtv mtv-channels" },
    h(TopBar, { nav, catalog, playing }),
    h(
      "div",
      { class: "mtv-cols" },
      h(Groups, { catalog, className: "mtv-card" }),
      h(
        "section",
        {
          ref: list,
          class: "mtv-card mtv-list",
          "aria-label": q ? `Results for ${q}` : group?.label || group?.name || "Channels"
        },
        (status || error) && h("p", { class: error ? "ltv-error" : "ltv-status" }, error || status),
        shown.map((c) =>
          h(ChannelRow, {
            key: c.id,
            channel: c,
            programmes: guide[c.id],
            now,
            picked: c === channel,
            favorite: favorites.has(c.id),
            act
          })
        ),
        rows.length > limit && h(More, { key: limit, onMore: () => setLimit(limit + PAGE) })
      ),
      h(Info, { channel, programmes: channel && guide[channel.id], now, menu: openMenu })
    ),
    menu &&
      h(ChannelMenu, {
        api,
        ...menu,
        programmes: guide[menu.channel.id],
        catalog,
        tune,
        bindBack: nav.bindBack,
        close: () => setMenu(null)
      })
  );
}
