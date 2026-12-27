// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
import { h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import {
  bandColor,
  canReplay,
  channelGroups,
  copies,
  historyFor,
  localStart,
  scoreboard,
  shiftDay,
  sportsDay,
  sportsId,
  startTime,
  statusText
} from "./sports.js";
import { Crest, hasTable, Mark, Table } from "./artwork.js";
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
const heading = (title, ...rest) =>
  h("header", { class: "lsp-ghead" }, h("h3", null, title), ...rest);

/** One channel: tap to watch full screen, with a muted preview and catch-up beside it. */
function ChannelRow({ row, state, best, preview, setPreview, tune, playing }) {
  const live = state === "live";
  const showing = preview?.id === row.id;
  const watch = (id) => {
    setPreview(null);
    tune(row, id);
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
              tune(preview);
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

/** Form, meetings and table for the two sides; everything here gives results away. */
function Background({ game, follows }) {
  const [results, setResults] = useState([]);
  useEffect(() => {
    const controller = new AbortController();
    const date = sportsDay(game.start);
    scoreboard(game.leagueId, shiftDay(date, -7), date, controller.signal)
      .then(setResults)
      .catch(() => {});
    return () => controller.abort();
  }, []);
  const { meetings, form } = historyFor(game, results);
  return [
    form.some((f) => f.results.length) &&
      h(
        "section",
        { class: "lsp-panel", key: "form" },
        heading("Last 7 days"),
        form.map(
          ({ team, results }) =>
            results.length > 0 &&
            h(
              "div",
              { key: team.teamKey, class: "lsp-form" },
              h("p", null, h(Crest, { team, size: 22 }), h("b", null, team.short || team.name)),
              results.map((g) => {
                const { mark, us, them } = outcome(g, team.teamKey);
                return h(
                  "p",
                  { key: g.id },
                  h("i", { class: `lsp-wl is-${mark}` }, mark),
                  h("span", null, them?.short || them?.name),
                  h("b", null, `${us?.score}–${them?.score}`)
                );
              })
            )
        )
      ),
    meetings.length > 0 &&
      h(
        "section",
        { class: "lsp-panel", key: "meetings" },
        heading("Earlier meetings"),
        meetings.map((g) =>
          h(
            "p",
            { key: g.id, class: "lsp-fact" },
            h("span", null, new Date(g.start).toLocaleDateString()),
            h("b", null, g.teams.map((t) => `${t.short || t.name} ${t.score}`).join(" · "))
          )
        )
      ),
    hasTable(game.leagueId) &&
      h(Table, {
        key: "table",
        leagueId: game.leagueId,
        follows,
        only: game.teams.map((t) => t.teamKey)
      })
  ];
}

/** Score by quarter, period, half or inning. */
function LineScore({ game }) {
  const count = Math.max(...game.teams.map((t) => t.periods?.length || 0));
  if (count < 2) return null;
  const columns = Array.from({ length: count }, (_, i) => i);
  return h(
    "div",
    { class: "lsp-panel lsp-line" },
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

export async function reminderKey(getAccount, profile, game) {
  return `livetv:reminder:${await sportsId("reminder", await getAccount(), profile, game.id)}`;
}
function Reminder({ game, profile, getAccount }) {
  const [key, setKey] = useState("");
  const [enabled, setEnabled] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    async function read() {
      const storageKey = await reminderKey(getAccount, profile, game);
      setKey(storageKey);
      setEnabled(Boolean(localStorage.getItem(storageKey)));
    }
    read().catch(() => setFailed(true));
  }, []);
  function toggle() {
    try {
      if (enabled) localStorage.removeItem(key);
      else localStorage.setItem(key, String(game.start));
      setEnabled(!enabled);
    } catch {
      setFailed(true);
    }
  }
  if (failed) return h("p", { class: "lsp-empty" }, "Reminders unavailable on this device.");
  return h(
    "button",
    {
      type: "button",
      class: "lsp-action",
      disabled: !key,
      "aria-pressed": enabled,
      onClick: toggle
    },
    h(Icon, { name: "bell", size: 16, fill: enabled }),
    enabled ? "Reminder set" : "Remind me"
  );
}

/** Every other game of the day in one swipeable line. */
function GameStrip({ games, game, hide, now, open }) {
  const current = useRef(null);
  useEffect(() => {
    const node = current.current;
    if (node) node.parentNode.scrollLeft = node.offsetLeft - 16;
  }, []);
  return h(
    "nav",
    { class: "lsp-games", "aria-label": "Other games" },
    games.map((g) => {
      const scores = !hide && ["live", "final"].includes(g.state);
      const on = g.id === game.id;
      return h(
        "button",
        {
          type: "button",
          key: g.id,
          ref: on ? current : null,
          class: "lsp-mini",
          "aria-current": on,
          "aria-label": g.title,
          onClick: () => open(g)
        },
        g.teams.length === 2
          ? g.teams.map((t) =>
              h(
                "span",
                { key: t.id },
                h(Crest, { team: t, size: 16 }),
                h("b", null, t.abbr || t.short),
                scores && h("strong", null, t.score)
              )
            )
          : h("b", { class: "lsp-minititle" }, g.title),
        h(
          "small",
          { class: g.state === "live" ? "lsp-livetext" : "" },
          g.state === "upcoming"
            ? startTime(g)
            : g.state === "final"
              ? "Final"
              : statusText(g, now, hide)
        )
      );
    })
  );
}

function Scoreboard({ game, hide, now, follows, follow }) {
  const live = game.state === "live";
  const scores = !hide && ["live", "final"].includes(game.state);
  const status = h(
    "span",
    { class: `lsp-hbadge${live ? " is-live" : ""}` },
    live ? "LIVE" : game.state === "final" ? "FINAL" : statusText(game, now, hide)
  );
  if (game.teams.length !== 2)
    return h(
      "section",
      { class: "lsp-board lsp-board-solo" },
      status,
      h(Mark, { id: game.leagueId, name: game.league, size: 56 }),
      h("h2", null, game.title)
    );
  const [a, b] = game.teams;
  const [left, right] = [bandColor(a.color), bandColor(b.color)];
  const lead = Number(a.score) - Number(b.score);
  const side = (t) => {
    const found = follows.find((f) => f.teamKey === t.teamKey);
    return h(
      "div",
      { class: "lsp-side" },
      h(Crest, { team: t, size: 72 }),
      h("b", null, t.short || t.name),
      !hide && t.record && h("small", null, t.record),
      h(
        "button",
        {
          type: "button",
          class: "lsp-followbtn",
          "aria-pressed": Boolean(found),
          "aria-label": `${found ? "Unfollow" : "Follow"} ${t.name}`,
          onClick: () => follow(game, t, found)
        },
        h(Icon, { name: "star", size: 14, fill: Boolean(found) }),
        found ? "Following" : "Follow"
      )
    );
  };
  return h(
    "section",
    {
      class: "lsp-board",
      "aria-label": game.title,
      style: {
        background: `linear-gradient(100deg,${left} 0%,${left}99 38%,${right}99 62%,${right} 100%)`
      }
    },
    side(a),
    h(
      "div",
      { class: "lsp-mid" },
      status,
      scores
        ? h(
            "p",
            { class: "lsp-score" },
            h("strong", { class: lead < 0 ? "is-behind" : "" }, a.score),
            h("i", null, "–"),
            h("strong", { class: lead > 0 ? "is-behind" : "" }, b.score)
          )
        : h(
            "p",
            { class: "lsp-score" },
            h("i", null, game.leagueId.startsWith("soccer/") ? "v" : "at")
          ),
      scores && h("small", null, live ? statusText(game, now) : game.detail)
    ),
    side(b)
  );
}

export function Game({
  game,
  games,
  hide,
  toggleScores,
  now,
  open,
  close,
  follows,
  follow,
  ...controls
}) {
  const header = useRef(null);
  useEffect(() => {
    header.current?.querySelector("button")?.focus({ preventScroll: true });
    header.current?.scrollIntoView({ block: "start" });
  }, []);
  const leagueFollow = follows.find((f) => f.kind === "league" && f.leagueId === game.leagueId);
  const day = sportsDay(game.start);
  const others = games.filter((g) => sportsDay(g.start) === day);
  const fact = (label, value) =>
    value && h("p", { class: "lsp-fact" }, h("span", null, label), h("b", null, value));
  return h(
    "article",
    { class: "lsp-gamepage" },
    h(
      "header",
      { class: "lsp-gtop", ref: header },
      h(IconButton, { icon: "back", label: "Back to Sports", onClick: close }),
      h(Mark, { id: game.leagueId, name: game.league, size: 26 }),
      h("b", null, game.league),
      h("span", { class: "ltv-spacer" }),
      h(IconButton, {
        icon: hide ? "eyeOff" : "eye",
        label: hide ? "Show scores" : "Hide scores",
        pressed: hide,
        onClick: toggleScores
      })
    ),
    others.length > 1 && h(GameStrip, { games: others, game, hide, now, open }),
    h(
      "div",
      { class: "lsp-gcols" },
      h(
        "div",
        null,
        h(Scoreboard, { game, hide, now, follows, follow }),
        h(
          "div",
          { class: "lsp-actions" },
          game.state === "upcoming" && h(Reminder, { game, ...controls }),
          h(
            "button",
            {
              type: "button",
              class: "lsp-action",
              "aria-pressed": Boolean(leagueFollow),
              onClick: () => follow(game, null, leagueFollow)
            },
            h(Icon, { name: "star", size: 16, fill: Boolean(leagueFollow) }),
            `${leagueFollow ? "Following" : "Follow"} ${game.league}`
          )
        ),
        heading(game.state === "final" ? "Watch again" : "Where to watch"),
        h(ChannelPicker, { matches: game.matches, state: game.state, ...controls })
      ),
      h(
        "aside",
        null,
        !hide && game.state !== "upcoming" && game.teams.length === 2 && h(LineScore, { game }),
        h(
          "section",
          { class: "lsp-panel" },
          heading("Game info"),
          fact("Start", localStart(game.start)),
          fact("Event", game.note),
          fact("Venue", game.venue),
          fact("Listed on", (game.broadcasts || []).join(", "))
        ),
        !hide && game.teams.length === 2 && h(Background, { game, follows })
      )
    )
  );
}
