// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
import { h } from "preact";
import { useState } from "preact/hooks";
import { Icon } from "./icons.js";
import { clock, guideWindow, nowNext, progress } from "./epg.js";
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

function ChannelRow({ channel, programmes, now, favorite, toggleFavorite, tune, disabled }) {
  const { now: current, next } = nowNext(programmes, now);
  return h(
    "div",
    { class: "ltv-row" },
    h(
      "button",
      { type: "button", class: "ltv-rowbtn", disabled, onClick: () => tune(channel) },
      h(Logo, { channel }),
      h(
        "span",
        { class: "ltv-rowmain" },
        h(
          "span",
          { class: "ltv-line" },
          channel.number != null && h("span", { class: "ltv-num" }, channel.number),
          h("span", { class: "ltv-name" }, channel.name)
        ),
        current
          ? [
              h("span", { class: "ltv-now", key: "n" }, current.title),
              h(Bar, { key: "b", value: progress(current, now) }),
              next &&
                h("span", { class: "ltv-next", key: "x" }, `${clock(next.start)}  ${next.title}`)
            ]
          : h("span", { class: "ltv-next" }, channel.group || "No guide information")
      )
    ),
    toggleFavorite &&
      h(
        "button",
        {
          type: "button",
          class: "ltv-star",
          "aria-pressed": favorite,
          "aria-label": favorite
            ? `Remove ${channel.name} from favourites`
            : `Add ${channel.name} to favourites`,
          onClick: () => toggleFavorite(channel)
        },
        h(Icon, { name: "star", size: 18, fill: favorite })
      )
  );
}

export function Home({ api, catalog, back, openGuide, openSports, openPlaylists, tune, playing }) {
  const { groups, group, selectGroup, virtual, remember, favorites, toggleFavorite } = catalog;
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(60);
  const now = useNow();
  const q = searching ? query.trim() : "";
  const { rows, status, error } = useChannels(
    api,
    group?.id,
    q,
    q ? null : virtual,
    remember,
    EMPTY[group?.id]
  );
  const shown = rows.slice(0, limit);
  const { from, to } = guideWindow(now, { back: 1, hours: 4 });
  const guide = useGuide(api, shown, from, to);
  const tools = [
    ["search", searching ? "Close" : "Search", () => setSearching(!searching), searching],
    ["guide", "Guide", openGuide],
    openSports && ["trophy", "Sports", openSports],
    openPlaylists && ["list", "Playlists", openPlaylists]
  ].filter(Boolean);
  return h(
    "div",
    { class: "ltv-page" },
    h(
      "header",
      { class: "ltv-head" },
      back && h(IconButton, { icon: "back", label: "Back", onClick: back }),
      h("h1", { class: "ltv-title" }, "Live TV")
    ),
    h(
      "div",
      { class: "ltv-tools", role: "toolbar", "aria-label": "Live TV tools" },
      tools.map(([icon, label, onClick, pressed]) =>
        h(
          "button",
          { type: "button", key: icon, class: "ltv-tool", onClick, "aria-pressed": pressed },
          h(Icon, { name: pressed ? "close" : icon }),
          h("span", null, label)
        )
      )
    ),
    searching &&
      h(
        "label",
        { class: "ltv-search" },
        h(Icon, { name: "search", size: 18 }),
        h("input", {
          type: "search",
          placeholder: "Search channels",
          value: query,
          autoFocus: true,
          "aria-label": "Search channels",
          onInput: (e) => {
            setQuery(e.currentTarget.value);
            setLimit(60);
          }
        })
      ),
    h(SourcePill, { ...catalog, disabled: playing }),
    h(
      "div",
      { class: "ltv-body" },
      h(GroupRail, {
        groups,
        selected: q ? null : group?.id,
        select: (id) => {
          setSearching(false);
          setLimit(60);
          selectGroup(id);
        }
      }),
      h(
        "section",
        { class: "ltv-pane", "aria-live": "polite" },
        h("h2", null, q ? `Results for “${q}”` : group?.label || group?.name || ""),
        (status || error) && h("p", { class: error ? "ltv-error" : "ltv-status" }, error || status),
        h(
          "div",
          { class: "ltv-rows" },
          shown.map((channel) =>
            h(ChannelRow, {
              key: channel.id,
              channel,
              programmes: guide[channel.id],
              now,
              favorite: favorites.has(channel.id),
              toggleFavorite,
              tune,
              disabled: playing
            })
          )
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
