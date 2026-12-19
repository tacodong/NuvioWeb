// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
import { h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { leagues } from "./leagues.js";
import {
  copies,
  localStart,
  loadSchedule,
  scoreboard,
  shiftDay,
  sportsDay,
  sportsId
} from "./sports.js";
import { button, ChannelPicker, Game, scoreline } from "./game.js";

const competitions = Object.entries(leagues)
  .filter(([id]) => !id.startsWith("guide/") && id !== "hockey/ahl")
  .sort((a, b) => a[1].localeCompare(b[1]));
function choose(title, rows, current, set) {
  return h(
    "label",
    null,
    title,
    h(
      "select",
      { onChange: (e) => set(e.target.value) },
      rows.map(([id, name]) => h("option", { key: id, value: id, selected: id === current }, name))
    )
  );
}
function nextGames(games, follows) {
  return games.filter((g) =>
    follows.some((f) =>
      f.kind === "league" ? f.leagueId === g.leagueId : g.teams.some((t) => t.teamKey === f.teamKey)
    )
  );
}
export function SportsHub({ api, bindBack, profile, getAccount, ...controls }) {
  const today = sportsDay();
  const [date, setDate] = useState(today);
  const [league, setLeague] = useState("basketball/nba");
  const [region, setRegion] = useState("US");
  const [tab, setTab] = useState("Schedule");
  const [query, setQuery] = useState("");
  const [hide, setHide] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [limit, setLimit] = useState(24);
  const [reminder, setReminder] = useState("");
  const origin = useRef(null);
  const game = data?.games.find((g) => g.id === selected);
  function close() {
    setSelected(null);
    requestAnimationFrame(() => document.getElementById(origin.current)?.focus());
  }
  useEffect(() => {
    bindBack(game ? close : null);
    return () => bindBack(null);
  }, [game]);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setError("");
    setData(null);
    setLimit(24);
    async function load() {
      const range = { from: date, to: date, region, channelsFrom: "" };
      let events = [];
      if (league && tab !== "Networks") {
        try {
          events = await scoreboard(league, date, date, signal);
        } catch {
          if (signal.aborted) return;
          setError("Scoreboard unavailable. Showing guide events only.");
        }
      }
      const result = await loadSchedule(api, range, events);
      if (!signal.aborted) setData(result);
    }
    load().catch((e) => {
      if (!signal.aborted) setError(e.message);
    });
    return () => controller.abort();
  }, [league, date, region, refresh, tab === "Networks"]);
  useEffect(() => {
    let active = true;
    async function check() {
      const account = await getAccount();
      const now = Date.now();
      for (const g of data.games.filter((g) => Math.abs(g.start - now) < 300000)) {
        const key = `livetv:reminder:${await sportsId("reminder", account, profile, g.id)}`;
        if (active && localStorage.getItem(key)) {
          setReminder(`${g.title} · ${localStart(g.start)}`);
          localStorage.removeItem(key);
        }
      }
    }
    if (!data) return;
    const tick = () => {
      if (!document.hidden) check().catch(() => {});
    };
    tick();
    const timer = setInterval(tick, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [data]);
  async function follow(g, t, existing) {
    try {
      const id = existing?.id || t?.id || (await sportsId("sports-league", g.leagueId));
      const team = t
        ? { leagueId: g.leagueId, teamKey: t.teamKey, name: t.name, short: t.short, color: t.color }
        : undefined;
      await api.follow(id, !existing, team);
      const item = {
        id,
        kind: t ? "team" : "league",
        leagueId: g.leagueId,
        name: g.league,
        ...team
      };
      setData(
        (previous) =>
          previous && {
            ...previous,
            follows: existing
              ? previous.follows.filter((f) => f.id !== id)
              : [...previous.follows.filter((f) => f.id !== id), item]
          }
      );
    } catch (e) {
      setError(e.message);
    }
  }
  const message = error && h("p", { role: "alert" }, error);
  const alert =
    reminder &&
    h(
      "p",
      { role: "alert" },
      "Starting soon: ",
      reminder,
      " ",
      button("Dismiss", () => setReminder(""))
    );
  if (game)
    return h(
      "section",
      null,
      alert,
      message,
      h(Game, {
        key: game.id,
        game,
        games: data.games,
        api,
        hide,
        open: (g) => setSelected(g.id),
        close,
        follow,
        follows: data.follows,
        profile,
        getAccount,
        ...controls
      })
    );
  const rows = data?.games || [];
  const filtered = (tab === "My Sports" ? nextGames(rows, data?.follows || []) : rows).filter((g) =>
    `${g.title} ${g.league} ${g.broadcasts.join(" ")}`
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  );
  const groups = new Map();
  for (const g of filtered.slice(0, limit)) {
    if (!groups.has(g.league)) groups.set(g.league, []);
    groups.get(g.league).push(g);
  }
  return h(
    "section",
    null,
    alert,
    h(
      "div",
      { class: "tv-row" },
      ["Schedule", "My Sports", "Networks"].map((name) =>
        button(
          name,
          () => {
            setTab(name);
            setLimit(24);
          },
          { key: name, "aria-pressed": tab === name }
        )
      ),
      button(hide ? "Show scores" : "Hide scores", () => setHide(!hide)),
      button("Refresh", () => setRefresh(refresh + 1))
    ),
    choose(
      "Day (Eastern)",
      Array.from({ length: 15 }, (_, i) => {
        const day = shiftDay(today, i - 7);
        return [day, i === 7 ? "Today" : day];
      }),
      date,
      setDate
    ),
    choose(
      "Guide region",
      ["US", "CA", "UK", "IE", "AU", "OTHER"].map((r) => [r, r]),
      region,
      setRegion
    ),
    tab !== "Networks" &&
      choose("Scoreboard", [["", "Guide only"], ...competitions], league, setLeague),
    tab !== "Networks" &&
      h(
        "label",
        null,
        "Find events",
        h("input", {
          type: "search",
          value: query,
          onInput: (e) => {
            setQuery(e.target.value);
            setLimit(24);
          }
        })
      ),
    message,
    !data && !error && h("p", { role: "status" }, "Loading schedule…"),
    data &&
      tab === "Networks" &&
      (data.networks.length
        ? data.networks.map((n) =>
            h(
              "details",
              { key: n.name },
              h("summary", null, n.name),
              h(ChannelPicker, { api, matches: n.matches, state: "live", ...controls })
            )
          )
        : h(
            "p",
            null,
            date === today ? "No matched networks." : "Networks are available for today."
          )),
    data &&
      tab === "My Sports" &&
      h(
        "div",
        { class: "tv-row" },
        data.follows.map((f) =>
          button(
            f.name,
            () => setLeague(competitions.some(([id]) => id === f.leagueId) ? f.leagueId : ""),
            { key: f.id }
          )
        )
      ),
    data &&
      tab !== "Networks" &&
      (filtered.length
        ? [...groups].map(([name, games]) =>
            h(
              "details",
              { key: name, open: true },
              h("summary", null, name),
              h(
                "div",
                { class: "channels" },
                games.map((g) =>
                  button(
                    [
                      h("small", null, g.state.toUpperCase(), " · ", localStart(g.start)),
                      h("strong", null, scoreline(g, hide)),
                      h("small", null, `${copies(g.matches).length} matched channels`)
                    ],
                    () => {
                      origin.current = `tv-${g.id}`;
                      setSelected(g.id);
                    },
                    { id: `tv-${g.id}`, key: g.id }
                  )
                )
              )
            )
          )
        : h(
            "p",
            null,
            tab === "My Sports"
              ? "No followed events in this selection. Follow a team or league on a game page."
              : "No events in this selection."
          )),
    tab !== "Networks" &&
      filtered.length > limit &&
      button("More events", () => setLimit(limit + 24))
  );
}
