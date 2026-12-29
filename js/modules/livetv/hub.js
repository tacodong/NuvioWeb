// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
import { h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { hasScoreboard, leagues, leaguesOf, sportOf, sports, sportsOrder } from "./leagues.js";
import {
  boardPlan,
  clearBoards,
  copies,
  dayRows,
  gameName,
  loadSchedule,
  localStart,
  mergeScores,
  myRows,
  regionName,
  scoreboard,
  scoreboards,
  scoresOf,
  shiftDay,
  shortChannelName,
  sportsDay,
  sportsId
} from "./sports.js";
import { Crest, Mark } from "./artwork.js";
import {
  Band,
  BigScore,
  channelLine,
  GameCard,
  Spotlight,
  Status,
  StylePicker,
  STYLES
} from "./cards.js";
import { hasTable, SpotTable, useTable } from "./tables.js";
import { FollowPage, FollowPill, LeaguesPage, Rail, TablesPage } from "./browse.js";
import { button, ChannelPicker, Game } from "./game.js";
import { reminderKey } from "./reminders.js";
import { Icon } from "./icons.js";
import { IconButton, useNow } from "./parts.js";
import { clock } from "./epg.js";

const TABS = [
  ["mine", "star", "My Sports"],
  ["all", "now", "All Events"],
  ["networks", "networks", "Networks"]
];
// All Events never asks the public feed for more than this many leagues at once.
const EVERY_SPORT = 16;
const ONE_SPORT = 12;
const ROW = 40;

/** A choice kept per profile on this device; storage that is off only forgets it. */
function useStored(name, initial) {
  const [value, setValue] = useState(() => {
    try {
      return localStorage.getItem(name);
    } catch {
      return initial;
    }
  });
  return [
    value,
    (next) => {
      setValue(next);
      try {
        localStorage.setItem(name, next);
      } catch {
        // Kept for this visit only.
      }
    }
  ];
}

/** A round icon button that shows its name while it is chosen or has the keyboard's focus. */
function Round({ icon, label, ...props }) {
  return h(
    "button",
    { type: "button", class: "lsp-round", "aria-label": label, title: label, ...props },
    h(Icon, { name: icon, size: 21, fill: icon === "star" && props["aria-pressed"] }),
    h("span", null, label)
  );
}

/** "PIT 24 – 17 CLE": the last result of a followed row, which leads back to the earlier games. */
function LastResult({ game, hide, onClick }) {
  const scores = scoresOf(game, hide);
  if (!scores) return null;
  const [a, b] = game.teams.map((t) => t.abbr || t.short);
  return h(
    "button",
    {
      type: "button",
      class: "lsp-last",
      "aria-label": `Earlier games. Last: ${gameName(game)}`,
      onClick
    },
    h(Icon, { name: "back", size: 13 }),
    `${a} ${scores.left} – ${scores.right} ${b}`
  );
}

function Row({ row, hide, ...card }) {
  const strip = useRef(null);
  const [more, setMore] = useState(false);
  const { games, start, follow, title } = row;
  const first = Math.max(0, start);
  const shown = more ? games : games.slice(0, first + ROW);
  useEffect(() => {
    const node = strip.current;
    const card = node.children[first];
    if (first && card) node.scrollLeft = card.offsetLeft - node.children[0].offsetLeft;
  }, [first]);
  const back = () => {
    const node = strip.current;
    node.scrollLeft = 0;
    node.querySelector("button").focus({ preventScroll: true });
  };
  const last = follow && [...games].reverse().find((g) => g.state === "final");
  return h(
    "section",
    { class: "lsp-row" },
    h(
      "header",
      null,
      follow &&
        (follow.kind === "team"
          ? h(Crest, { team: follow, size: 26 })
          : h(Mark, { id: follow.leagueId, name: leagues[follow.leagueId], size: 26 })),
      h(
        "h3",
        null,
        title || (follow.kind === "team" ? follow.name : leagues[follow.leagueId] || follow.name)
      ),
      last && h(LastResult, { game: last, hide, onClick: back })
    ),
    h(
      "div",
      { class: "lsp-strip", ref: strip },
      shown.map((game) => h(GameCard, { key: game.id, game, hide, ...card })),
      shown.length < games.length &&
        h(
          "button",
          { type: "button", class: "lsp-more", onClick: () => setMore(true) },
          `${games.length - shown.length} more`
        )
    )
  );
}

function LeagueTiles({ title, ids, open, all, round }) {
  return h(
    "section",
    { class: "lsp-row" },
    title && h("header", null, h("h3", null, title)),
    h(
      "div",
      { class: `lsp-strip ${round ? "lsp-bubbles" : "lsp-tiles"}` },
      ids.map((id) =>
        h(
          "button",
          { type: "button", key: id, onClick: () => open(id) },
          h("i", null, h(Mark, { id, name: leagues[id], size: round ? 50 : 38 })),
          h("b", null, leagues[id])
        )
      ),
      all &&
        h(
          "button",
          { type: "button", key: "all", onClick: all.open },
          h("i", null, h(Icon, { name: all.icon, size: 28 })),
          h("b", null, all.label)
        )
    )
  );
}

/** All Events' side panel: the highlighted game, its table or the channels that have it. */
function Panel({ game, look, hide, now, follows }) {
  const { table } = useTable(!hide && hasTable(game.leagueId) ? game.leagueId : "");
  const channels = copies(game.matches);
  return h(
    "aside",
    { class: "lsp-side" },
    h(
      Band,
      { game, look },
      h(BigScore, { game, hide }),
      h(Status, { game, now, hide }),
      h("small", { class: "lsp-soft" }, game.league)
    ),
    h("h2", null, gameName(game)),
    h(
      "p",
      { class: "lsp-soft" },
      [game.venue || game.note, channelLine(game)].filter(Boolean).join(" · ")
    ),
    table?.rows.length
      ? h(SpotTable, { table, game, follows })
      : channels.length > 0 &&
          h(
            "section",
            { class: "lsp-spottable" },
            h("h3", { class: "lsp-over" }, "On your channels"),
            channels
              .slice(0, 6)
              .map((c) =>
                h(
                  "p",
                  { key: c.id },
                  h("b", null, shortChannelName(c.name)),
                  h("span", null, c.quality)
                )
              )
          )
  );
}

function DayRail({ date, today, set }) {
  const names = { [-1]: "Yesterday", 0: "Today", 1: "Tomorrow" };
  return h(
    Rail,
    { class: "lsp-pills lsp-days", current: date },
    Array.from({ length: 15 }, (_, i) => {
      const day = shiftDay(today, i - 7);
      return h(
        "button",
        {
          type: "button",
          key: day,
          class: "lsp-pill",
          "aria-pressed": day === date,
          onClick: () => set(day)
        },
        names[i - 7] ||
          new Date(`${day}T12:00:00Z`).toLocaleDateString(undefined, {
            weekday: "short",
            day: "numeric",
            timeZone: "UTC"
          })
      );
    })
  );
}

export function SportsHub({
  api,
  bindBack,
  profile,
  getAccount,
  close,
  root,
  watching,
  ...controls
}) {
  const today = sportsDay();
  const now = useNow();
  // Pages open on top of each other; Back takes the last one off.
  const [trail, setTrail] = useState([{ view: "mine", sport: "", league: "" }]);
  const page = trail[trail.length - 1];
  const { view, sport, league } = page;
  const [date, setDate] = useState(today);
  const [region, setRegion] = useState("US");
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const [hidden, setHidden] = useStored(`livetv:sportsHide:${profile}`, "");
  const hide = hidden === "1";
  const setHide = (on) => setHidden(on ? "1" : "");
  const [stored, setLook] = useStored(`livetv:sportsCards:${profile}`, "split");
  const look = STYLES.some(([id]) => id === stored) ? stored : "split";
  const [picking, setPicking] = useState(stored === null);
  const [changes, setChanges] = useState(0);
  const [data, setData] = useState(null);
  const [follows, setFollows] = useState([]);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [lit, setLit] = useState("");
  const [reminder, setReminder] = useState("");
  const moved = useRef(false);
  const content = useRef(null);
  const origin = useRef(null);
  const settle = useRef(0);
  const loaded = useRef("");
  const game = selected && (data?.games.find((g) => g.id === selected.id) || selected);

  const go = (next, onTop) => {
    moved.current = true;
    setQuery("");
    setSearching(false);
    const target = { view: "all", sport: "", league: "", ...next };
    setTrail(onTop ? [...trail, target] : [target]);
  };
  const openLeague = (id) => go({ sport: sportOf(id), league: id }, true);
  const change = (next) => setTrail([...trail.slice(0, -1), { ...page, ...next }]);
  function leaveGame() {
    setSelected(null);
    requestAnimationFrame(() => document.getElementById(origin.current)?.focus());
  }
  function leavePicker() {
    if (stored === null) setLook("split");
    setPicking(false);
  }
  const back = picking
    ? leavePicker
    : game
      ? leaveGame
      : trail.length > 1
        ? () => setTrail(trail.slice(0, -1))
        : null;
  useEffect(() => {
    bindBack(back);
    return () => bindBack(null);
  }, [picking, game, trail]);
  // The button that opened a page can be gone with the old one; the keyboard goes on from the new page.
  useEffect(() => {
    if (!moved.current || content.current.contains(document.activeElement)) return;
    const bar = content.current.querySelector(".lsp-bar");
    const next = bar.querySelector('[aria-pressed="true"]') || bar.querySelector("button");
    next.focus({ preventScroll: true });
  }, [trail]);
  useEffect(() => {
    if (searching) content.current.querySelector(".lsp-search input")?.focus();
  }, [searching]);
  useEffect(() => () => clearTimeout(settle.current), []);

  // Tables, All leagues and Pick Your Teams keep the schedule that is already there.
  const schedule = { mine: today, all: `${date} ${sport} ${league}`, networks: today }[view];
  const place = schedule ? `${view} ${schedule} ${region}` : loaded.current;
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setError("");
    if (loaded.current !== place) setData(null);
    loaded.current = place;
    const day = view === "all" ? date : today;
    async function games(context) {
      const followed = context.follows.map((f) => f.leagueId);
      let plan = [];
      if (view === "mine") plan = boardPlan([...new Set(followed)].filter(hasScoreboard), today);
      else if (view === "all")
        plan = (league ? [league] : leaguesOf(sport, followed, region))
          .filter(hasScoreboard)
          .slice(0, sport ? ONE_SPORT : EVERY_SPORT)
          .map((id) => [id, day]);
      const boards = await scoreboards(plan, signal);
      if (boards.failed && !signal.aborted)
        setError("Some scoreboards are unavailable. Showing what loaded.");
      return boards.games;
    }
    const range = { from: day, to: day, region, channelsFrom: "" };
    loadSchedule(api, range, games, { match: (g) => sportsDay(g.start) === day })
      .then((result) => {
        if (signal.aborted) return;
        setFollows(result.follows || []);
        setData(result);
        // Without follows there is nothing on My Sports yet, so Sports opens on the day's games.
        if (view === "mine" && !result.follows?.length && !moved.current)
          setTrail([{ view: "all", sport: "", league: "" }]);
      })
      .catch((e) => !signal.aborted && setError(e.message));
    return () => controller.abort();
  }, [place, changes]);
  useEffect(() => {
    let active = true;
    async function check() {
      for (const g of data.games.filter((g) => Math.abs(g.start - Date.now()) < 300000)) {
        const key = await reminderKey(getAccount, profile, g);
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
  // Scores move on by themselves while a game is on; hidden tabs stay quiet. Only the league days
  // with a game under way are asked for again.
  const live = [
    ...new Set(
      (data?.games || [])
        .filter(
          (g) =>
            hasScoreboard(g.leagueId) &&
            g.state !== "final" &&
            g.start <= now &&
            now <= g.end + 7200000
        )
        .map((g) => `${g.leagueId} ${sportsDay(g.start)}`)
    )
  ].join();
  useEffect(() => {
    if (!live) return;
    const controller = new AbortController();
    const { signal } = controller;
    let busy = false;
    const timer = setInterval(async () => {
      if (document.hidden || watching?.current || busy) return;
      busy = true;
      const pairs = live.split(",").map((pair) => pair.split(" "));
      const fresh = await scoreboards(pairs, signal, (id, day) => scoreboard(id, day, day, signal));
      busy = false;
      if (!signal.aborted && fresh.games.length)
        setData((d) => d && { ...d, games: mergeScores(d.games, fresh.games) });
    }, 45000);
    return () => {
      clearInterval(timer);
      controller.abort();
    };
  }, [live]);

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
      setFollows((list) => [...list.filter((f) => f.id !== id), ...(existing ? [] : [item])]);
      setChanges((n) => n + 1);
    } catch (e) {
      setError(e.message);
    }
  }
  const open = (g, from = `tv-${g.id}`) => {
    origin.current = from || "lsp-spot";
    setSelected(g);
  };
  /** The spotlight follows the highlighted card once the pointer or focus rests on it. */
  const highlight = (g) => {
    clearTimeout(settle.current);
    settle.current = setTimeout(() => setLit(g.id), 200);
  };

  const needle = query.trim().toLowerCase();
  const games = (data?.games || []).filter(
    (g) =>
      (view !== "all" ||
        !sport ||
        (league ? g.leagueId === league : sportOf(g.leagueId) === sport)) &&
      `${g.title} ${g.league} ${(g.broadcasts || []).join(" ")}`.toLowerCase().includes(needle)
  );
  const followed = [...new Set(follows.map((f) => f.leagueId))].filter((id) => leagues[id]);
  const rows = !data
    ? []
    : view === "mine"
      ? myRows(games, follows, now)
      : view === "all"
        ? dayRows(games, now)
        : [];
  const first = rows[0]?.games[Math.max(0, rows[0].start)];
  const spot = rows.length > 0 && (games.find((g) => g.id === lit) || first);
  const card = { look, hide, follows, open, highlight, now, profile, getAccount };
  const list = rows.map((row) => h(Row, { key: `${place} ${row.key}`, row, ...card }));
  const common = { followed, follows, region };

  const alert =
    reminder &&
    h(
      "p",
      { role: "alert", class: "lsp-reminder" },
      h(Icon, { name: "bell", size: 16 }),
      h("span", null, "Starting soon: ", reminder),
      button("Dismiss", () => setReminder(""), { class: "lsp-pill" })
    );

  const main = {
    mine: () => [
      spot && h(Spotlight, { key: "spot", game: spot, ...card }),
      list,
      data &&
        !follows.length &&
        h(
          "div",
          { key: "none", class: "lsp-nothing" },
          h("b", null, "Follow teams and leagues to build My Sports"),
          h("p", { class: "lsp-soft" }, "Their games, results and tables show up here."),
          button("Pick your teams", () => go({ view: "follow" }, true), { class: "lsp-pill" })
        ),
      data &&
        follows.length > 0 &&
        !rows.length &&
        h(
          "p",
          { key: "quiet", class: "lsp-note" },
          needle ? "Nothing matches." : "No games from what you follow this week."
        ),
      data &&
        follows.length > 0 &&
        h(LeagueTiles, {
          key: "leagues",
          round: true,
          ids: followed,
          open: openLeague,
          all: { icon: "star", label: "Follow more", open: () => go({ view: "follow" }, true) }
        })
    ],
    all: () => {
      const ids = leaguesOf(sport, followed, region).filter(hasScoreboard);
      const all = sport && {
        icon: sport === "more" ? "more" : sport,
        label: "All leagues",
        open: () => go({ view: "leagues", sport }, true)
      };
      const soccer = sport === "soccer";
      const tiles =
        !league &&
        !needle &&
        h(LeagueTiles, {
          key: "leagues",
          title: soccer ? "" : "Leagues",
          round: soccer,
          ids: ids.slice(0, soccer ? 8 : 12),
          open: openLeague,
          all
        });
      return [
        league &&
          h(
            "header",
            { key: "league", class: "lsp-leaguehead" },
            h(Mark, { id: league, name: leagues[league], size: 72 }),
            h(
              "div",
              null,
              h("h2", null, leagues[league]),
              h("p", { class: "lsp-soft" }, sports[sport])
            ),
            h(FollowPill, { id: league, follows, follow }),
            hasTable(league) &&
              h(
                "button",
                {
                  type: "button",
                  class: "lsp-pill",
                  onClick: () => go({ view: "tables", league }, true)
                },
                h(Icon, { name: "trophy", size: 17 }),
                "Table"
              )
          ),
        h(
          "div",
          { key: "days", class: "lsp-dayline" },
          h(DayRail, { date, today, set: setDate }),
          regions
        ),
        soccer && tiles,
        h(
          "div",
          { key: "games", class: "lsp-cols" },
          h(
            "div",
            null,
            list,
            data &&
              !rows.length &&
              h(
                "p",
                { class: "lsp-note" },
                needle
                  ? "Nothing matches."
                  : league
                    ? `No ${leagues[league]} games on this day.`
                    : "Nothing on for this day."
              ),
            !soccer && tiles
          ),
          spot && h(Panel, { game: spot, look, hide, now, follows })
        )
      ];
    },
    networks: () => [
      h(
        "div",
        { key: "region", class: "lsp-dayline" },
        h("h2", { class: "lsp-h2" }, "Networks"),
        regions
      ),
      data &&
        (data.networks.length
          ? h(
              "div",
              { key: "list", class: "lsp-networks" },
              data.networks.map((n) => {
                const found = copies(n.matches);
                return h(
                  "details",
                  { key: n.name },
                  h(
                    "summary",
                    null,
                    h(Icon, { name: "tv", size: 22 }),
                    h("b", null, n.name),
                    h("small", null, found.length > 1 ? `${found.length} channels` : found[0]?.name)
                  ),
                  h(ChannelPicker, { api, matches: n.matches, state: "live", ...controls })
                );
              })
            )
          : h("p", { key: "none", class: "lsp-note" }, "No matched networks."))
    ],
    tables: () => h(TablesPage, { league, choose: (id) => change({ league: id }), ...common }),
    leagues: () => h(LeaguesPage, { key: sport, sport, open: openLeague, ...common }),
    follow: () => h(FollowPage, { sport, league, choose: change, follow, needle, ...common })
  };
  const regions = h(
    "label",
    { class: "lsp-region" },
    h("span", null, "Guide region"),
    h(
      "select",
      { onChange: (e) => setRegion(e.target.value) },
      ["US", "CA", "UK", "IE", "AU", "OTHER"].map((r) =>
        h(
          "option",
          { key: r, value: r, selected: r === region },
          r === "OTHER" ? "Other" : regionName(r)
        )
      )
    )
  );
  const searchable = /^(mine|all|follow)$/.test(view);

  return h(
    "div",
    { class: "ltv-page lsp" },
    h(
      "div",
      { ref: content, inert: Boolean(game || picking) },
      h("h1", { class: "lsp-sr" }, "Sports"),
      !game && alert,
      h(
        "div",
        { class: "lsp-bar" },
        h(
          "nav",
          { class: "lsp-main", "aria-label": "Sports pages" },
          (trail.length > 1 || !root) &&
            h(IconButton, {
              icon: "back",
              label: trail.length > 1 ? "Back" : "Back to Live TV",
              onClick: trail.length > 1 ? back : close
            }),
          TABS.map(([id, icon, label]) =>
            h(
              "button",
              {
                type: "button",
                key: id,
                class: "lsp-pill",
                "aria-pressed": view === id && !sport,
                onClick: () => go({ view: id })
              },
              h(Icon, { name: icon, size: 18, fill: id === "mine" }),
              label
            )
          )
        ),
        searching && searchable
          ? h(
              "label",
              { class: "lsp-search" },
              h(Icon, { name: "search", size: 18 }),
              h("input", {
                type: "search",
                placeholder: view === "follow" ? "Search teams" : "Search games, teams, leagues",
                "aria-label": view === "follow" ? "Search teams" : "Search games, teams, leagues",
                value: query,
                onInput: (e) => setQuery(e.target.value)
              })
            )
          : h(
              Rail,
              { class: "lsp-sports", current: sport },
              sportsOrder(region).map((s) =>
                h(Round, {
                  key: s,
                  icon: s,
                  label: sports[s],
                  "aria-pressed": sport === s && view !== "follow",
                  onClick: () => go({ sport: s })
                })
              )
            ),
        h(
          "div",
          { class: "lsp-tools" },
          searchable &&
            h(Round, {
              icon: searching ? "close" : "search",
              label: searching ? "Close search" : "Search",
              onClick: () => {
                setSearching(!searching);
                setQuery("");
              }
            }),
          h(Round, {
            icon: "trophy",
            label: "Tables",
            "aria-pressed": view === "tables",
            onClick: () => view !== "tables" && go({ view: "tables", league }, true)
          }),
          h(Round, {
            icon: hide ? "eyeOff" : "eye",
            label: hide ? "Show scores" : "Hide scores",
            onClick: () => setHide(!hide)
          }),
          h(Round, {
            icon: "star",
            label: "Follow",
            "aria-pressed": view === "follow",
            onClick: () => view !== "follow" && go({ view: "follow", sport, league }, true)
          }),
          controls.openMultiview &&
            h(Round, { icon: "multiview", label: "Multiview", onClick: controls.openMultiview }),
          h(Round, { icon: "cards", label: "Card style", onClick: () => setPicking(true) }),
          h(Round, {
            icon: "refresh",
            label: "Refresh",
            onClick: () => {
              clearBoards();
              setChanges(changes + 1);
            }
          }),
          h("b", { class: "ltv-clock" }, clock(now))
        )
      ),
      error && h("p", { role: "alert", class: "ltv-error" }, error),
      schedule &&
        !data &&
        !error &&
        h("p", { role: "status", class: "lsp-note" }, "Loading schedule…"),
      main[view]()
    ),
    game &&
      h(
        Game,
        {
          key: game.id,
          game,
          api,
          look,
          hide,
          toggleScores: () => setHide(!hide),
          now,
          close: leaveGame,
          follow,
          follows,
          profile,
          getAccount,
          ...controls
        },
        alert,
        error && h("p", { role: "alert", class: "ltv-error" }, error)
      ),
    picking &&
      !game &&
      h(StylePicker, {
        look,
        hide,
        setHide,
        pick: (id) => {
          setLook(id);
          setPicking(false);
        },
        close: leavePicker
      })
  );
}
