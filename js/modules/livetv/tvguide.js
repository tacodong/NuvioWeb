// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
import { h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { clock, guideWindow, minutesLeft, nowNext, place, progress, slots } from "./epg.js";
import {
  Bar,
  EMPTY,
  GroupRail,
  IconButton,
  Logo,
  SourcePill,
  useChannels,
  useGuide,
  useNow
} from "./parts.js";

const HOUR_PX = 216;
const CHANNEL_PX = 230;
const HOURS = 6;

function Hero({ channel, programme, now, sourceName }) {
  if (!channel) return h("section", { class: "ltv-hero ltv-hero-empty" });
  const live = programme && programme.start <= now && now < programme.end;
  return h(
    "section",
    { class: "ltv-hero", "aria-live": "polite" },
    h(Logo, { channel, wide: true }),
    h(
      "div",
      { class: "ltv-hero-text" },
      h(
        "p",
        { class: "ltv-hero-meta" },
        [channel.number, channel.name].filter((v) => v != null).join(" "),
        sourceName && ` · ${sourceName}`,
        live && h("span", { class: "ltv-live" }, "LIVE")
      ),
      h("h2", null, programme?.title || channel.name),
      programme &&
        h(
          "p",
          { class: "ltv-hero-time" },
          `${clock(programme.start)} – ${clock(programme.end)}`,
          live && ` · ${minutesLeft(programme, now)} min left`
        ),
      live && h(Bar, { value: progress(programme, now) }),
      programme?.description && h("p", { class: "ltv-hero-desc" }, programme.description)
    )
  );
}

function Track({ channel, programmes = [], win, now, focus, play }) {
  const blocks = programmes
    .map((p) => ({ p, at: place(p, win, HOUR_PX) }))
    .filter((b) => b.at && b.at.width > 6);
  const width = HOURS * HOUR_PX;
  return h(
    "div",
    { class: "ltv-track", style: { width: `${width}px` } },
    blocks.length
      ? blocks.map(({ p, at }) => {
          const live = p.start <= now && now < p.end;
          const past = p.end <= now;
          const replay = past && p.catchup;
          return h(
            "button",
            {
              type: "button",
              key: p.id || p.start,
              class: `ltv-prog${live ? " is-live" : ""}${past ? " is-past" : ""}`,
              style: { left: `${at.left}px`, width: `${at.width - 4}px` },
              title: p.title,
              onFocus: () => focus(channel, p),
              onMouseEnter: () => focus(channel, p),
              onClick: () =>
                live ? play(channel) : replay ? play(channel, p.id) : focus(channel, p)
            },
            h("b", null, at.clipped ? `‹ ${p.title}` : p.title),
            at.width > 50 &&
              h(
                "small",
                null,
                at.width > 120 ? `${clock(p.start)} – ${clock(p.end)}` : clock(p.start),
                replay ? " · Replay" : ""
              ),
            live && at.width > 70 && h(Bar, { value: progress(p, now) })
          );
        })
      : h(
          "button",
          {
            type: "button",
            class: "ltv-prog ltv-prog-empty",
            style: { left: "0px", width: `${width - 4}px` },
            onFocus: () => focus(channel, null),
            onClick: () => play(channel)
          },
          h("i", null, "No information")
        )
  );
}

export function TvGuide({ api, catalog, close, tune, playing }) {
  const { groups, group, selectGroup, virtual, remember, sources, source } = catalog;
  const now = useNow();
  const [shift, setShift] = useState(0);
  const [limit, setLimit] = useState(60);
  const [selected, setSelected] = useState(null);
  const scroller = useRef(null);
  const win = guideWindow(now, { back: 1, hours: HOURS, shift });
  const { rows, status, error } = useChannels(
    api,
    group?.id,
    "",
    virtual,
    remember,
    EMPTY[group?.id]
  );
  const shown = rows.slice(0, limit);
  const guide = useGuide(api, shown, win.from, win.to);
  const channel = selected?.channel || shown[0];
  const programme =
    selected && selected.channel === channel && selected.programme !== undefined
      ? selected.programme
      : channel && nowNext(guide[channel.id], now).now;
  const focus = (c, p) => setSelected({ channel: c, programme: p });
  const nowX = ((now - win.from) / 3600000) * HOUR_PX;
  useEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = 0;
  }, [shift, group?.id]);
  const sourceName = sources.find((s) => s.id === source)?.name;
  return h(
    "div",
    { class: "ltv-page ltv-guide" },
    h(
      "header",
      { class: "ltv-head" },
      h(IconButton, { icon: "back", label: "Back to Live TV", onClick: close }),
      h("h1", { class: "ltv-title" }, "TV Guide"),
      h("span", { class: "ltv-spacer" }),
      h(IconButton, { icon: "now", label: "Jump to now", onClick: () => setShift(0) })
    ),
    h(Hero, { channel, programme, now, sourceName }),
    h(
      "div",
      { class: "ltv-gbar" },
      h(SourcePill, { ...catalog, disabled: playing }),
      h("span", { class: "ltv-spacer" }),
      h("b", { class: "ltv-clock" }, clock(now)),
      h(
        "button",
        { type: "button", class: "ltv-shift", onClick: () => setShift(shift - 2) },
        "‹ Earlier"
      ),
      h(
        "button",
        { type: "button", class: "ltv-shift", onClick: () => setShift(shift + 2) },
        "Later ›"
      )
    ),
    h(
      "div",
      { class: "ltv-gbody" },
      h(GroupRail, {
        groups,
        selected: group?.id,
        compact: true,
        select: (id) => {
          setLimit(60);
          setSelected(null);
          selectGroup(id);
        }
      }),
      h(
        "div",
        { class: "ltv-epg", ref: scroller },
        (status || error) && h("p", { class: error ? "ltv-error" : "ltv-status" }, error || status),
        h(
          "div",
          { class: "ltv-grid", style: { width: `${CHANNEL_PX + HOURS * HOUR_PX}px` } },
          h(
            "div",
            { class: "ltv-ruler" },
            h(
              "span",
              { class: "ltv-date" },
              new Date(win.from).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
                year: "numeric"
              })
            ),
            slots(win).map((t) => h("span", { key: t, class: "ltv-tick" }, clock(t)))
          ),
          shown.map((c) =>
            h(
              "div",
              { class: "ltv-erow", key: c.id },
              h(
                "div",
                { class: "ltv-cell" },
                h(
                  "button",
                  {
                    type: "button",
                    disabled: playing,
                    "aria-current": c === channel,
                    onFocus: () => focus(c, undefined),
                    onClick: () => tune(c)
                  },
                  h("span", { class: "ltv-num" }, c.number),
                  h(Logo, { channel: c }),
                  h("span", { class: "ltv-name" }, c.name)
                )
              ),
              h(Track, { channel: c, programmes: guide[c.id], win, now, focus, play: tune })
            )
          ),
          nowX > 0 &&
            nowX < HOURS * HOUR_PX &&
            h("i", { class: "ltv-nowline", style: { left: `${CHANNEL_PX + nowX}px` } })
        ),
        rows.length > limit &&
          h(
            "button",
            { type: "button", class: "ltv-more", onClick: () => setLimit(limit + 60) },
            "Show more channels"
          )
      )
    )
  );
}
