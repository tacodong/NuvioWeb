// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
// A game's own page, opened over the schedule from the right like Nuvio+IPTV's MuiGamePage.kt.
import { h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import {
  canReplay,
  channelGroups,
  copies,
  gameName,
  historyFor,
  homeFirst,
  localStart,
  scoreboard,
  scoresOf,
  shiftDay,
  sportsDay
} from "./sports.js";
import { Crest, Mark } from "./artwork.js";
import { Band, BigScore, Status } from "./cards.js";
import { FullTable, hasTable, useTable } from "./tables.js";
import { useReminder } from "./reminders.js";
import { Icon } from "./icons.js";
import { IconButton } from "./parts.js";

export function button(label, onClick, props = {}) {
  return h("button", { type: "button", onClick, ...props }, label);
}
function Preview({ api, channel, loadHls }) {
  const video = useRef(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const node = video.current;
    let active = true,
      engine;
    async function start() {
      const url = await api.playback(channel.id);
      if (!active) return;
      if (node.canPlayType("application/vnd.apple.mpegurl")) node.src = url;
      else {
        await loadHls();
        if (!active) return;
        const Hls = globalThis.Hls;
        if (!Hls?.isSupported()) throw new Error();
        engine = new Hls({ maxBufferLength: 10 });
        engine.on(Hls.Events.ERROR, (_, event) => {
          if (event.fatal) setError(true);
        });
        engine.loadSource(url);
        engine.attachMedia(node);
      }
    }
    start().catch(() => {
      if (active) setError(true);
    });
    return () => {
      active = false;
      engine?.destroy();
      node.pause();
      node.removeAttribute("src");
      node.load();
    };
  }, [channel.id]);
  return h(
    "div",
    { class: "lsp-preview" },
    h("video", {
      ref: video,
      muted: true,
      autoPlay: true,
      playsInline: true,
      controls: true,
      onError: () => setError(true),
      "aria-label": `Live preview: ${channel.name}`
    }),
    error && h("p", { role: "alert" }, "Preview unavailable. Try the full player.")
  );
}
const ROWS = 6;

/** One channel: tap to watch full screen, with a muted preview and catch-up beside it. */
function ChannelRow({ row, rows, state, best, preview, setPreview, tune, playing }) {
  const live = state === "live";
  const showing = preview?.id === row.id;
  const watch = (id) => {
    setPreview(null);
    tune(row, id, { name: "Sports channels", rows });
  };
  const sub = [row.number && `Ch ${row.number}`, best && "Best match"].filter(Boolean).join(" · ");
  return h(
    "div",
    { class: `lsp-chan${showing ? " is-on" : ""}` },
    h(
      "button",
      {
        type: "button",
        class: "lsp-chanbtn",
        disabled: playing,
        "aria-label": `${live ? "Watch live" : "Watch current broadcast"}: ${row.name}`,
        onClick: () => watch()
      },
      h("span", { class: "lsp-play" }, h(Icon, { name: "play", size: 16 })),
      h("span", { class: "lsp-chantext" }, h("b", null, row.name), sub && h("small", null, sub)),
      row.quality && h("span", { class: "lsp-quality" }, row.quality)
    ),
    canReplay(row) &&
      h(IconButton, {
        icon: "replay",
        label: `${state === "final" ? "Replay" : "Start over"}: ${row.name}`,
        onClick: () => !playing && watch(row.archive.id)
      }),
    h(IconButton, {
      icon: showing ? "close" : "preview",
      label: `${showing ? "Close preview" : "Preview"}: ${row.name}`,
      pressed: showing,
      onClick: () => !playing && setPreview(showing ? null : row)
    })
  );
}

export function ChannelPicker({ api, loadHls, matches, state, tune, playing }) {
  const [preview, setPreview] = useState(null);
  const [open, setOpen] = useState({});
  const rows = copies(matches);
  if (!rows.length)
    return h(
      "p",
      { class: "lsp-empty" },
      state === "upcoming"
        ? "No channel lists this game yet. Check again closer to the start."
        : "No channel in your playlists matches this game."
    );
  const groups = channelGroups(rows);
  return h(
    "div",
    { class: "lsp-watch" },
    preview &&
      h(
        "div",
        { class: "lsp-previewbox" },
        h(Preview, { key: preview.id, api, channel: preview, loadHls }),
        h(
          "div",
          { class: "lsp-previewbar" },
          h("b", null, preview.name),
          button(
            "Full screen",
            () => {
              setPreview(null);
              tune(preview, null, { name: "Sports channels", rows });
            },
            { class: "ltv-chip", disabled: playing }
          )
        )
      ),
    groups.map(({ title, channels }) => {
      const all = open[title] || channels.length <= ROWS + 1;
      return h(
        "section",
        { key: title, class: "lsp-changroup" },
        groups.length > 1 && h("h4", null, title, h("small", null, channels.length)),
        (all ? channels : channels.slice(0, ROWS)).map((row) =>
          h(ChannelRow, {
            key: row.id,
            row,
            rows,
            state,
            best: row === rows[0] && rows.length > 1,
            preview,
            setPreview,
            tune,
            playing
          })
        ),
        !all &&
          button(`Show all ${channels.length}`, () => setOpen({ ...open, [title]: true }), {
            class: "ltv-chip"
          })
      );
    })
  );
}

function outcome(game, teamKey) {
  const us = game.teams.find((t) => t.teamKey === teamKey);
  const them = game.teams.find((t) => t !== us);
  const d = Number(us?.score) - Number(them?.score);
  return { mark: d > 0 ? "W" : d < 0 ? "L" : "D", us, them };
}

/** Each side's last results and their meetings, from the week before; asked for when the tab opens. */
function Form({ game }) {
  const [results, setResults] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    const date = sportsDay(game.start);
    const done = (rows) => !controller.signal.aborted && setResults(rows);
    scoreboard(game.leagueId, shiftDay(date, -7), date, controller.signal).then(done, () =>
      done([])
    );
    return () => controller.abort();
  }, []);
  if (!results) return h("p", { class: "lsp-note", role: "status" }, "Getting recent results…");
  const { meetings, form } = historyFor(game, results);
  if (!form.some((f) => f.results.length))
    return h("p", { class: "lsp-note" }, "No results in the last 7 days.");
  return [
    h("h3", { key: "title", class: "lsp-over" }, "Last 7 days"),
    h(
      "div",
      { key: "form", class: "lsp-forms" },
      form.map(({ team, results }) =>
        h(
          "div",
          { key: team.teamKey, class: "lsp-form" },
          h("p", null, h(Crest, { team, size: 24 }), h("b", null, team.short || team.name)),
          results.map((g) => {
            const { mark, us, them } = outcome(g, team.teamKey);
            return h(
              "p",
              { key: g.id },
              h("i", { class: `lsp-wl is-${mark}` }, mark),
              h("span", null, them?.short || them?.name),
              h("b", null, `${us?.score}–${them?.score}`)
            );
          }),
          !results.length && h("p", null, h("span", null, "No games"))
        )
      )
    ),
    meetings.length > 0 && h("h3", { key: "met", class: "lsp-over" }, "Earlier meetings"),
    meetings.map((g) =>
      h(
        "p",
        { key: g.id, class: "lsp-fact" },
        h("span", null, new Date(g.start).toLocaleDateString()),
        h("b", null, g.teams.map((t) => `${t.short || t.name} ${t.score}`).join(" · "))
      )
    )
  ];
}

/** Score by quarter, period, half or inning. */
function LineScore({ game }) {
  const count = Math.max(...game.teams.map((t) => t.periods?.length || 0));
  if (count < 2) return null;
  const columns = Array.from({ length: count }, (_, i) => i);
  return h(
    "div",
    { class: "lsp-line" },
    h(
      "table",
      { "aria-label": "Score by period" },
      h(
        "thead",
        null,
        h(
          "tr",
          null,
          h("th"),
          columns.map((i) => h("th", { key: i }, i + 1)),
          h("th", null, "T")
        )
      ),
      h(
        "tbody",
        null,
        game.teams.map((t) =>
          h(
            "tr",
            { key: t.id },
            h("th", { scope: "row" }, t.abbr || t.short),
            columns.map((i) => h("td", { key: i }, t.periods[i] || "–")),
            h("td", null, h("b", null, t.score))
          )
        )
      )
    )
  );
}

const ordinal = (n) => {
  const tail = n % 100 > 10 && n % 100 < 14 ? 0 : n % 10;
  return n + (["th", "st", "nd", "rd"][tail] || "th");
};
/** "3rd and 5th in the table", when both teams are in the same part of it. */
function Places({ game }) {
  const { table } = useTable(game.leagueId);
  for (const { name, rows } of table?.groups || []) {
    const places = game.teams.map((t) => rows.find((r) => r.teamKey === t.teamKey)?.rank);
    if (places.every(Boolean))
      return ` · ${places.map(ordinal).join(" and ")} in ${table.groups.length > 1 ? name : "the table"}`;
  }
  return null;
}

function Action({ icon, label, ...props }) {
  return h(
    "button",
    { type: "button", class: "lsp-pill", ...props },
    h(Icon, { name: icon, size: 18, fill: props["aria-pressed"] && icon !== "eyeOff" }),
    label
  );
}
function Reminder({ game, ...controls }) {
  const { ready, on, toggle } = useReminder({ game, ...controls });
  return h(Action, {
    icon: "bell",
    label: on ? "Reminder set" : "Remind me",
    disabled: !ready,
    "aria-pressed": on,
    onClick: toggle
  });
}

export function Game({
  game,
  look,
  hide,
  toggleScores,
  now,
  close,
  follows,
  follow,
  children,
  ...controls
}) {
  const sheet = useRef(null);
  const [chosen, setChosen] = useState("");
  const two = game.teams?.length === 2;
  const shown = !hide && two;
  const final = game.state === "final";
  const replays = final && copies(game.matches).some((c) => canReplay(c));
  const channels = ["channels", replays ? "Replays" : "Channels", replays ? "replay" : "tv"];
  const tabs = [
    (!final || replays) && channels,
    shown &&
      scoresOf(game, hide) &&
      game.teams.some((t) => t.periods?.length > 1) && ["overview", "Overview", "now"],
    shown && ["form", "Form", "form"],
    shown && hasTable(game.leagueId) && ["table", "Table", "trophy"],
    ["info", "Info", "info"],
    final && !replays && channels
  ].filter(Boolean);
  const tab = tabs.some(([id]) => id === chosen) ? chosen : tabs[0][0];
  useEffect(() => {
    const node = sheet.current;
    (node.querySelector(".lsp-chanbtn") || node.querySelector("button"))?.focus({
      preventScroll: true
    });
    // The page behind stays where it is.
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = "hidden";
    return () => (document.documentElement.style.overflow = overflow);
  }, []);
  const leagueFollow = follows.find((f) => f.kind === "league" && f.leagueId === game.leagueId);
  const fact = (label, value) =>
    value && h("p", { class: "lsp-fact" }, h("span", null, label), h("b", null, value));
  return h(
    "div",
    { class: "lsp-veil", onClick: (e) => e.target === e.currentTarget && close() },
    h(
      "article",
      {
        ref: sheet,
        class: "lsp-sheet",
        role: "dialog",
        "aria-modal": "true",
        "aria-labelledby": "lsp-game"
      },
      children,
      h(
        "header",
        { class: "lsp-sheethead" },
        h(IconButton, { icon: "back", label: "Back to Sports", onClick: close }),
        h(
          "span",
          { class: "lsp-league" },
          h(Mark, { id: game.leagueId, name: game.league, size: 22 }),
          h("span", null, game.league)
        ),
        h(IconButton, {
          icon: hide ? "eyeOff" : "eye",
          label: hide ? "Show scores" : "Hide scores",
          pressed: hide,
          onClick: toggleScores
        })
      ),
      h(
        Band,
        { game, look, big: true },
        h(BigScore, { game, hide }),
        h(Status, { game, now, hide }),
        shown &&
          game.teams.some((t) => t.record) &&
          h("small", { class: "lsp-soft" }, game.teams.map((t) => t.record || "–").join("  ·  "))
      ),
      h("h2", { id: "lsp-game" }, gameName(game)),
      h(
        "p",
        { class: "lsp-soft" },
        game.venue || localStart(game.start),
        shown && hasTable(game.leagueId) && h(Places, { game })
      ),
      h(
        "div",
        { class: "lsp-actions" },
        game.state === "upcoming" && h(Reminder, { game, ...controls }),
        (game.teams || []).map((t) => {
          const found = follows.find((f) => f.kind === "team" && f.teamKey === t.teamKey);
          return h(Action, {
            key: t.id,
            icon: "star",
            label: t.short || t.name,
            "aria-label": `${found ? "Unfollow" : "Follow"} ${t.name}`,
            "aria-pressed": Boolean(found),
            onClick: () => follow(game, t, found)
          });
        }),
        h(Action, {
          icon: "star",
          label: game.league,
          "aria-label": `${leagueFollow ? "Unfollow" : "Follow"} ${game.league}`,
          "aria-pressed": Boolean(leagueFollow),
          onClick: () => follow(game, null, leagueFollow)
        })
      ),
      h(
        "div",
        { class: "lsp-sheettabs", role: "tablist" },
        tabs.map(([id, label, icon]) =>
          h(
            "button",
            {
              type: "button",
              key: id,
              role: "tab",
              "aria-selected": tab === id,
              onClick: () => setChosen(id)
            },
            h(Icon, { name: icon, size: 18 }),
            label
          )
        )
      ),
      h(
        "section",
        { role: "tabpanel", class: "lsp-tabpanel" },
        tab === "channels" &&
          h(ChannelPicker, { matches: game.matches, state: game.state, ...controls }),
        tab === "overview" && h(LineScore, { game }),
        tab === "form" && h(Form, { game }),
        tab === "table" && h(FullTable, { leagueId: game.leagueId, follows, game }),
        tab === "info" && [
          fact(homeFirst(game) ? "Kick-off" : "Starts", localStart(game.start)),
          fact("Stadium", game.venue),
          fact("On TV", (game.broadcasts || []).join(", ")),
          fact("Round", game.note),
          fact("Competition", game.league)
        ]
      )
    )
  );
}
