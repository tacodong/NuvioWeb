// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
import { h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import {
  canReplay,
  copies,
  historyFor,
  localStart,
  scoreboard,
  shiftDay,
  sportsDay,
  standings,
  sportsId
} from "./sports.js";

export function button(label, onClick, props = {}) {
  return h("button", { type: "button", onClick, ...props }, label);
}
export function scoreline(game, hide) {
  if (!game.teams.length || hide || !["live", "final"].includes(game.state)) return game.title;
  return game.teams.map((t) => `${t.short || t.name} ${t.score}`).join(" · ");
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
    null,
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
export function ChannelPicker({ api, loadHls, matches, state, tune, playing }) {
  const [preview, setPreview] = useState(null);
  const rows = copies(matches);
  if (!rows.length) return h("p", null, "No channel matched this event.");
  return h(
    "section",
    null,
    preview && h(Preview, { key: preview.id, api, channel: preview, loadHls }),
    rows.map((row) =>
      h(
        "div",
        { class: "tv-row", key: row.id },
        h(
          "strong",
          null,
          [row.number, row.name, row.quality, row.region].filter(Boolean).join(" · ")
        ),
        button(
          preview?.id === row.id ? "Close preview" : "Preview live",
          () => setPreview(preview?.id === row.id ? null : row),
          { disabled: playing }
        ),
        button(
          state === "live" ? "Watch live" : "Watch current broadcast",
          () => {
            setPreview(null);
            tune(row);
          },
          { disabled: playing }
        ),
        canReplay(row) &&
          button(
            state === "final" ? "Replay" : "Start over",
            () => {
              setPreview(null);
              tune(row, row.archive.id);
            },
            { disabled: playing }
          )
      )
    )
  );
}
function Overview({ game, hide }) {
  const [results, setResults] = useState([]);
  const [table, setTable] = useState([]);
  useEffect(() => {
    if (hide || game.teams.length !== 2) return;
    const controller = new AbortController();
    const date = sportsDay(game.start);
    standings(game, controller.signal)
      .then(setTable)
      .catch(() => {});
    scoreboard(game.leagueId, shiftDay(date, -7), date, controller.signal)
      .then(setResults)
      .catch(() => {});
    return () => controller.abort();
  }, [hide]);
  const { meetings, form } = historyFor(game, results);
  function panel(title, content) {
    return content && h("details", { open: true }, h("summary", null, title), content);
  }
  function rows(list) {
    return list.map((g) => h("p", { key: g.id }, localStart(g.start), " · ", scoreline(g, false)));
  }
  const records = game.teams.filter((t) => t.record);
  return h(
    "section",
    null,
    h("h3", null, "Overview"),
    h(
      "div",
      { class: "tv-grid" },
      panel("Start time", h("p", null, localStart(game.start), h("br"), game.note || game.title)),
      panel("Listed networks", game.broadcasts.join(" · ")),
      panel("Venue", game.venue),
      !hide &&
        table.length > 0 &&
        panel(
          "Standings",
          table.map((line) => h("p", null, line))
        ),
      !hide &&
        records.length > 0 &&
        panel(
          "Current records",
          records.map((t) => h("p", { key: t.id }, t.name, " · ", t.record))
        ),
      !hide &&
        form.map(
          ({ team, results }) =>
            results.length > 0 && panel(`${team.short} · recent form`, rows(results))
        ),
      !hide && meetings.length > 0 && panel("Earlier meetings", rows(meetings))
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
  return failed
    ? h("p", null, "Reminders unavailable on this device.")
    : button(enabled ? "Remove reminder" : "Remind me in Sports Hub", toggle, { disabled: !key });
}
export function Game({ game, games, hide, open, close, follows, follow, ...controls }) {
  const index = games.indexOf(game);
  const header = useRef(null);
  useEffect(() => {
    header.current?.focus();
    header.current?.scrollIntoView({ block: "start" });
  }, []);
  const leagueFollow = follows.find((f) => f.kind === "league" && f.leagueId === game.leagueId);
  return h(
    "article",
    null,
    button("← Sports", close, { ref: header, class: "lsp-backchip" }),
    h(
      "div",
      { class: "tv-row" },
      games
        .slice(Math.max(0, index - 3), index + 4)
        .map((g) =>
          button(scoreline(g, hide), () => open(g), { key: g.id, "aria-pressed": g.id === game.id })
        )
    ),
    h("p", null, game.league, " · ", hide ? game.state : game.detail || game.state),
    h("h2", null, game.title),
    h(
      "div",
      { class: "tv-grid" },
      game.teams.map((t) => {
        const found = follows.find((f) => f.teamKey === t.teamKey);
        return h(
          "section",
          { key: t.id, style: { borderTop: `5px solid ${t.color}` } },
          h("h3", null, t.name),
          !hide &&
            ["live", "final"].includes(game.state) &&
            h("strong", { class: "score" }, t.score),
          button(found ? "Unfollow team" : "Follow team", () => follow(game, t, found))
        );
      })
    ),
    h(
      "div",
      { class: "tv-row" },
      button(leagueFollow ? "Unfollow league" : "Follow league", () =>
        follow(game, null, leagueFollow)
      ),
      game.state === "upcoming" && h(Reminder, { game, ...controls })
    ),
    game.state === "upcoming" && h(Overview, { game, hide }),
    h("h3", null, "Matched channels"),
    h(ChannelPicker, { matches: game.matches, state: game.state, ...controls })
  );
}
