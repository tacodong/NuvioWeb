// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
// The Modern TV Guide: details on top, groups at the side, and a time axis that pans without pages.
import { h } from "preact";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import {
  HOUR,
  MINUTE,
  SLOT,
  clock,
  dayLabel,
  dayStart,
  guideBounds,
  guideCells,
  guideDays,
  minutesLeft,
  nowNext,
  progress,
  slotStart,
  slots,
  titleMarks,
  windowAround
} from "./epg.js";
import { Icon } from "./icons.js";
import { Bar, EMPTY, Logo, useChannels, useGuide, useNow } from "./parts.js";
import {
  ChannelMenu,
  Dialog,
  Groups,
  MenuItem,
  More,
  Pill,
  RoundButton,
  Tag,
  TopBar,
  memo
} from "./modern.js";

const PAGE = 60;

function Details({ channel, programme, now, sourceName }) {
  if (!channel) return h("section", { class: "mtv-details" });
  const live = programme && programme.start <= now && now < programme.end;
  const today = programme && dayStart(programme.start) === dayStart(now);
  const when = !programme
    ? null
    : live
      ? "On now"
      : !today
        ? dayLabel(programme.start, now)
        : programme.end <= now
          ? "Earlier"
          : "Later";
  const marks = programme && titleMarks(programme);
  return h(
    "section",
    { class: "mtv-details", "aria-label": "Programme details" },
    h("div", { class: "mtv-art" }, h(Logo, { key: channel.id, channel })),
    h(
      "div",
      { class: "mtv-detailtext" },
      h(
        "p",
        { class: "mtv-over" },
        [channel.number, channel.name, when, sourceName]
          .filter((v) => v != null && v !== "")
          .join(" · ")
      ),
      h(
        "div",
        { class: "mtv-titleline" },
        h("h2", null, marks ? marks.title : channel.name),
        marks?.live && programme.end > now && h(Tag, { kind: "live" }, "LIVE"),
        marks?.isNew && h(Tag, { kind: "new" }, "NEW"),
        channel.catchupDays > 0 && h(Tag, null, "CATCH-UP")
      ),
      programme
        ? h(
            "p",
            { class: "mtv-when" },
            [
              programme.subtitle,
              `${today || live ? "" : `${dayLabel(programme.start, now)} `}${clock(programme.start)} – ${clock(programme.end)}`,
              live && `${minutesLeft(programme, now)} min left`
            ]
              .filter(Boolean)
              .join(" · ")
          )
        : h("p", { class: "mtv-when" }, "No guide for this channel"),
      live && h(Bar, { value: progress(programme, now) }),
      programme?.description && h("p", { class: "mtv-desc" }, programme.description)
    )
  );
}

const NameCell = memo(function NameCell({ channel, picked, favorite, act }) {
  return h(
    "button",
    {
      type: "button",
      class: "mtv-name",
      "aria-current": picked,
      onFocus: () => act.current.pick(channel),
      onMouseEnter: () => act.current.pick(channel),
      onClick: () => act.current.tune(channel),
      onContextMenu: (e) => {
        e.preventDefault();
        act.current.menu(channel);
      }
    },
    h(Logo, { channel }),
    h(
      "span",
      { class: "mtv-nametext" },
      h("b", null, channel.name),
      channel.number != null && h("small", null, channel.number)
    ),
    favorite && h("span", { class: "is-star" }, h(Icon, { name: "star", size: 16, fill: true })),
    channel.catchupDays > 0 && h("span", null, h(Icon, { name: "history", size: 16 }))
  );
});

const Row = memo(function Row({ channel, programmes, loading, from, to, px, now, picked, act }) {
  if (!loading && !programmes?.length)
    return h(
      "div",
      { class: "mtv-row" },
      h(
        "button",
        {
          type: "button",
          class: "mtv-cell is-empty",
          style: { left: 0, width: `${(to - from) * px - 6}px` },
          onFocus: () => act.current.pick(channel),
          onMouseEnter: () => act.current.pick(channel),
          onClick: () => act.current.tune(channel)
        },
        h("span", { class: "mtv-celltext" }, h("span", null, h("b", null, channel.name)))
      )
    );
  return h(
    "div",
    { class: "mtv-row" },
    guideCells(programmes, from, to).map(({ start, end, programme: p }) => {
      const width = (end - start) * px;
      const style = { left: `${(start - from) * px}px`, width: `${Math.max(2, width - 6)}px` };
      if (!p)
        return h(
          "span",
          { key: `gap${start}`, class: "mtv-cell is-gap", style },
          width > 90 &&
            h(
              "span",
              { class: "mtv-celltext" },
              h("small", null, loading ? "Loading listings…" : "No information")
            )
        );
      const live = p.start <= now && now < p.end;
      const past = p.end <= now;
      const marks = titleMarks(p);
      return h(
        "button",
        {
          type: "button",
          key: p.id || p.start,
          class: `mtv-cell${live ? " is-live" : ""}${past ? " is-past" : ""}${picked === p.start ? " is-picked" : ""}${width < 90 ? " is-slim" : ""}`,
          style,
          title: p.title,
          "aria-label": `${p.title}, ${clock(p.start)} to ${clock(p.end)}, ${channel.name}`,
          onFocus: () => act.current.pick(channel, p),
          onMouseEnter: () => act.current.pick(channel, p),
          onClick: () => act.current.open(channel, p)
        },
        h(
          "span",
          { class: "mtv-celltext" },
          h(
            "span",
            null,
            past && p.catchup && width >= 96 && h(Icon, { name: "replay", size: 16 }),
            h("b", null, marks.title),
            width >= 145 && marks.live && !past && h(Tag, { kind: "live" }, "LIVE"),
            width >= 145 && marks.isNew && h(Tag, { kind: "new" }, "NEW")
          )
        ),
        live &&
          h(
            "span",
            { class: "mtv-cellbar" },
            h("i", { style: { width: `${((now - start) / (end - start)) * 100}%` } })
          )
      );
    })
  );
});

function Ruler({ from, to, px, now }) {
  const nowX = (now - from) * px;
  const chip = clock(now);
  return [
    ...slots({ from, to }).map((t) => {
      const x = (t - from) * px - 22;
      if (x < 0 || (x + 76 > nowX - 28 && x < nowX + 62)) return null;
      const midnight = t === dayStart(t);
      return h(
        "span",
        { key: t, class: midnight ? "is-midnight" : "", style: { left: `${x}px` } },
        midnight
          ? `${new Date(t).toLocaleDateString(undefined, { weekday: "short" })} ${clock(t)}`
          : clock(t)
      );
    }),
    nowX >= 0 &&
      now < to &&
      h(
        "span",
        { key: "now", class: "is-now", style: { left: `${Math.max(0, nowX - 28)}px` } },
        chip
      )
  ];
}

export function TvGuide({ api, catalog, nav, tune: open, playing }) {
  const { group, virtual, lineup, sources, source, favorites, searching, query } = catalog;
  const now = useNow();
  const [limit, setLimit] = useState(PAGE);
  const [picked, setPicked] = useState(null);
  const [menu, setMenu] = useState(null);
  const [info, setInfo] = useState(null);
  const [days, setDays] = useState(false);
  const [groupsOpen, setGroupsOpen] = useState(true);
  const [size, setSize] = useState({ width: 0, view: 0 });
  const [edge, setEdge] = useState(() => slotStart(now));
  const q = searching ? query.trim() : "";
  const { rows, status, error } = useChannels(
    api,
    group?.id,
    q,
    q ? null : virtual,
    lineup,
    EMPTY[group?.id]
  );
  const bounds = guideBounds(
    now,
    rows.reduce((most, c) => Math.max(most, c.catchupDays || 0), 0)
  );
  const [win, setWin] = useState(() => windowAround(slotStart(now), guideBounds(now)));
  const shown = rows.slice(0, limit);
  const tune = (c, programmeId) =>
    open(c, programmeId, { name: q ? `“${q}”` : group?.label || group?.name, rows });
  const { guide, loaded } = useGuide(api, shown, win.from, win.to);

  // A little over three hours across the page. The scale stays the same when the groups are hidden.
  const px =
    Math.min(6.5, Math.max(3.4, (size.width - Math.min(330, size.width * 0.26)) / 195)) / MINUTE;
  const root = useRef(null);
  const body = useRef(null);
  const tracks = useRef(null);
  const ruler = useRef(null);
  const goal = useRef(slotStart(now));
  const following = useRef(true);
  const slid = useRef(new Set());

  useLayoutEffect(() => {
    const measure = () => {
      const next = { width: root.current.clientWidth, view: tracks.current.clientWidth };
      setSize((old) => (old.width === next.width && old.view === next.view ? old : next));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [groupsOpen]);

  /** Keeps the text of a show that began off-screen in view, for the rows on screen. */
  function slide() {
    const box = body.current;
    const left = tracks.current.scrollLeft;
    const list = tracks.current.querySelectorAll(".mtv-row");
    const tall = list[0]?.offsetHeight || 64;
    const first = Math.max(0, Math.floor(box.scrollTop / tall) - 1);
    const last = Math.min(list.length, Math.ceil((box.scrollTop + box.clientHeight) / tall) + 1);
    const next = new Set();
    for (let i = first; i < last; i++) {
      for (const cell of list[i].children) {
        const start = parseFloat(cell.style.left);
        const width = parseFloat(cell.style.width);
        if (start >= left) break;
        if (start + width <= left) continue;
        const text = cell.firstElementChild;
        if (!text) break;
        text.style.marginLeft = `${Math.max(0, Math.min(left - start, width - 64))}px`;
        // Little of the show is left on screen: its name matters more than its tags.
        text.classList.toggle("is-tight", start + width - left < 200);
        next.add(text);
        break;
      }
    }
    for (const text of slid.current)
      if (!next.has(text)) {
        text.style.marginLeft = "";
        text.classList.remove("is-tight");
      }
    slid.current = next;
  }
  function place() {
    const left = tracks.current.scrollLeft;
    ruler.current.style.transform = `translateX(${-left}px)`;
    slide();
    return win.from + left / px;
  }
  useLayoutEffect(() => {
    if (!size.view) return;
    tracks.current.scrollLeft = Math.round((goal.current - win.from) * px);
    place();
  }, [win.from, px, size.view]);
  useLayoutEffect(() => {
    if (size.view) slide();
  });

  function moveTo(time, follow = false) {
    const span = size.view / px;
    const to = Math.max(bounds.min, Math.min(time, bounds.max - span));
    goal.current = to;
    following.current = follow;
    setEdge(slotStart(to));
    if (to >= win.from && to + span <= win.to) {
      tracks.current.scrollLeft = Math.round((to - win.from) * px);
      place();
    } else setWin(windowAround(to, bounds));
  }
  function onPan() {
    const time = place();
    // The browser rounds scroll positions, so ignore the echo of our own move.
    if (Math.abs(time - goal.current) * px < 2) return;
    goal.current = time;
    following.current = false;
    if (slotStart(time) !== edge) setEdge(slotStart(time));
    const span = size.view / px;
    if (
      (time < win.from + HOUR / 2 && win.from > bounds.min) ||
      (time + span > win.to - HOUR / 2 && win.to < bounds.max)
    )
      setWin(windowAround(time, bounds));
  }
  // While nobody has moved the guide, it follows the clock from one half hour to the next.
  useEffect(() => {
    if (following.current && size.view) moveTo(slotStart(now), true);
  }, [slotStart(now)]);
  useEffect(() => {
    setLimit(PAGE);
    setPicked(null);
    body.current.scrollTop = 0;
  }, [group?.id, q]);
  useEffect(() => {
    if (searching) setGroupsOpen(true);
  }, [searching]);

  const channel = (picked && rows.find((c) => c.id === picked.id)) || shown[0];
  const listed = channel && guide[channel.id];
  const programme =
    picked?.programme && channel?.id === picked.id
      ? picked.programme
      : channel && nowNext(listed, now).now;
  const act = useRef(null);
  act.current = {
    tune,
    menu: (c) => setMenu({ channel: c }),
    pick: (c, p) =>
      setPicked((old) =>
        old?.id === c.id && old.programme === p ? old : { id: c.id, programme: p }
      ),
    open: (c, p) => {
      if (p.start <= now && now < p.end) tune(c);
      else if (p.end <= now && p.catchup) tune(c, p.id);
      else setInfo({ channel: c, programme: p });
    }
  };
  const pageKey = (e) => {
    if (e.key !== "PageUp" && e.key !== "PageDown") return;
    e.preventDefault();
    moveTo(goal.current + (e.key === "PageUp" ? -2 : 2) * HOUR);
  };
  const nowX = (now - win.from) * px;
  const width = `${(win.to - win.from) * px}px`;
  return h(
    "div",
    { class: "mtv mtv-guide", ref: root },
    h(TopBar, {
      guide: true,
      nav,
      catalog,
      playing,
      controls: [
        h(RoundButton, {
          key: "d",
          icon: "calendar",
          label: "Choose a day",
          onClick: () => setDays(true)
        }),
        h(RoundButton, {
          key: "n",
          icon: "now",
          label: "Jump to now",
          onClick: () => {
            setPicked(null);
            moveTo(slotStart(now), true);
          }
        }),
        h(RoundButton, {
          key: "e",
          icon: "back",
          label: "Earlier",
          onClick: () => moveTo(Math.ceil(goal.current / SLOT) * SLOT - SLOT)
        }),
        h(RoundButton, {
          key: "l",
          icon: "next",
          label: "Later",
          onClick: () => moveTo(slotStart(goal.current + MINUTE) + SLOT)
        })
      ]
    }),
    h(Details, {
      channel,
      programme,
      now,
      sourceName: sources.length > 1 && sources.find((s) => s.id === source)?.name
    }),
    h(
      "div",
      { class: `mtv-main${groupsOpen ? "" : " is-alone"}` },
      groupsOpen && h(Groups, { catalog, onHide: () => setGroupsOpen(false) }),
      h(
        "div",
        { class: "mtv-grid", onKeyDown: pageKey },
        h(
          "div",
          { class: "mtv-ruler" },
          h(
            "div",
            { class: "mtv-day" },
            !groupsOpen &&
              h(RoundButton, {
                icon: "guide",
                label: "Show groups",
                onClick: () => setGroupsOpen(true),
                wide: true
              }),
            h("b", null, dayLabel(edge, now))
          ),
          h(
            "div",
            { class: "mtv-times" },
            h("div", { ref: ruler }, h(Ruler, { from: win.from, to: win.to, px, now }))
          )
        ),
        (status || error) && h("p", { class: error ? "ltv-error" : "ltv-status" }, error || status),
        h(
          "div",
          { class: "mtv-body", ref: body, onScroll: slide },
          h(
            "div",
            { class: "mtv-names" },
            shown.map((c) =>
              h(NameCell, {
                key: c.id,
                channel: c,
                picked: c === channel,
                favorite: favorites.has(c.id),
                act
              })
            ),
            rows.length > limit && h(More, { key: limit, onMore: () => setLimit(limit + PAGE) })
          ),
          h(
            "div",
            { class: "mtv-tracks", ref: tracks, onScroll: onPan },
            h(
              "div",
              { style: { width } },
              size.view > 0 &&
                shown.map((c) =>
                  h(Row, {
                    key: c.id,
                    channel: c,
                    programmes: guide[c.id],
                    loading: c.hasGuide !== false && !loaded.has(c.id),
                    from: win.from,
                    to: win.to,
                    px,
                    now,
                    picked: c === channel ? (programme?.start ?? null) : null,
                    act
                  })
                ),
              shown.length > 0 &&
                nowX > 0 &&
                now < win.to &&
                h("i", { class: "mtv-nowline", style: { left: `${nowX - 1}px` } })
            )
          )
        )
      )
    ),
    days &&
      h(
        Dialog,
        { title: "Choose a day", close: () => setDays(false), bindBack: nav.bindBack },
        guideDays(bounds).map((d) =>
          h(MenuItem, {
            key: d,
            label: dayLabel(d, now),
            current: d === dayStart(edge),
            onClick: () => {
              setDays(false);
              if (d === dayStart(now)) moveTo(slotStart(now), true);
              else moveTo(d);
            }
          })
        )
      ),
    info &&
      h(
        Dialog,
        {
          title: titleMarks(info.programme).title,
          subtitle: info.channel.name,
          close: () => setInfo(null),
          bindBack: nav.bindBack,
          actions: [
            h(
              Pill,
              {
                key: "watch",
                icon: "play",
                primary: true,
                onClick: () => {
                  setInfo(null);
                  tune(info.channel);
                }
              },
              "Watch channel"
            ),
            h(
              Pill,
              {
                key: "options",
                icon: "more",
                onClick: () => {
                  setInfo(null);
                  setMenu({ channel: info.channel });
                }
              },
              "Options"
            )
          ]
        },
        h(
          "p",
          null,
          `${dayLabel(info.programme.start, now)}, ${clock(info.programme.start)} – ${clock(info.programme.end)}`
        ),
        info.programme.subtitle && h("p", null, info.programme.subtitle),
        info.programme.description && h("p", null, info.programme.description)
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
