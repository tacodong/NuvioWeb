// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
import { h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { leagues } from "./leagues.js";
import {
  bandColor,
  leagueTable,
  localStart,
  loadSchedule,
  scoreboard,
  shiftDay,
  sportsDay,
  sportsId,
  statusText
} from "./sports.js";
import { button, ChannelPicker, Game, reminderKey } from "./game.js";
import { Icon } from "./icons.js";
import { IconButton, useNow } from "./parts.js";
import { clock } from "./epg.js";

const competitions = Object.entries(leagues)
  .filter(([id]) => !id.startsWith("guide/") && id !== "hockey/ahl")
  .sort((a, b) => a[1].localeCompare(b[1]));
const hasScoreboard = (id) => competitions.some(([c]) => c === id);
const hasTable = (id) =>
  /^(football\/nfl|basketball\/(nba|wnba)|hockey\/nhl|baseball\/mlb|soccer\/)/.test(id || "");
const TABS = ["My Sports", "All Events", "Following", "Networks"];
const leagueColors = {
  "football/nfl": "#013369",
  "basketball/nba": "#c9082a",
  "basketball/wnba": "#ff6f00",
  "baseball/mlb": "#041e42",
  "hockey/nhl": "#111111",
  "football/college-football": "#1f5f3a",
  "soccer/eng.1": "#3d185c",
  "soccer/usa.1": "#00245d"
};
function leagueColor(id = "", name = "") {
  if (leagueColors[id]) return leagueColors[id];
  let n = 0;
  for (const c of id || name || "") n = (n * 31 + c.charCodeAt(0)) % 360;
  return `hsl(${n},45%,32%)`;
}
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function choose(title, rows, current, set) {
  return h(
    "label",
    { class: "lsp-select" },
    h("span", null, title),
    h(
      "select",
      { onChange: (e) => set(e.target.value) },
      rows.map(([id, name]) => h("option", { key: id, value: id, selected: id === current }, name))
    )
  );
}
function followed(g, follows) {
  return follows.some((f) =>
    f.kind === "league"
      ? f.leagueId === g.leagueId
      : (g.teams || []).some((t) => t.teamKey === f.teamKey)
  );
}

function Mark({ id, name, size = 16 }) {
  return h(
    "span",
    {
      class: "lsp-mark",
      style: {
        background: leagueColor(id, name),
        width: `${size}px`,
        height: `${size}px`,
        fontSize: `${Math.max(6, size * 0.34)}px`
      }
    },
    String(name || "?")
      .replace(/[^A-Z0-9]/gi, "")
      .slice(0, 3)
      .toUpperCase()
  );
}
function Crest({ team, size = 18 }) {
  return h(
    "span",
    {
      class: "lsp-crest",
      style: {
        background: team.color || "#496884",
        width: `${size}px`,
        height: `${size}px`,
        fontSize: `${Math.max(6, size * 0.3)}px`
      }
    },
    (team.abbr || team.short || team.name || "").slice(0, 3).toUpperCase()
  );
}
const star = h("span", { class: "lsp-fstar", title: "You follow this team" }, "★");

function Bell({ game, profile, getAccount }) {
  const [key, setKey] = useState("");
  const [on, setOn] = useState(false);
  useEffect(() => {
    reminderKey(getAccount, profile, game)
      .then((k) => {
        setKey(k);
        setOn(Boolean(localStorage.getItem(k)));
      })
      .catch(() => {});
  }, [game.id]);
  return h(
    "button",
    {
      type: "button",
      class: "lsp-bell",
      disabled: !key,
      "aria-pressed": on,
      "aria-label": on ? `Remove reminder for ${game.title}` : `Remind me about ${game.title}`,
      onClick: () => {
        try {
          if (on) localStorage.removeItem(key);
          else localStorage.setItem(key, String(game.start));
          setOn(!on);
        } catch {
          // Reminders need local storage; the bell simply stays off.
        }
      }
    },
    h(Icon, { name: "bell", size: 14, fill: on })
  );
}

function GameCard({ game, hide, follows, open, now, ...controls }) {
  const today = sportsDay(game.start) === sportsDay(now);
  const live = game.state === "live";
  const scores = !hide && ["live", "final"].includes(game.state);
  const network = game.broadcasts?.[0];
  return h(
    "div",
    { class: "lsp-card" },
    h(
      "button",
      { type: "button", class: "lsp-cardbtn", id: `tv-${game.id}`, onClick: () => open(game) },
      h(
        "span",
        { class: "lsp-ctop" },
        h(Mark, { id: game.leagueId, name: game.league, size: 14 }),
        h(
          "span",
          { class: "lsp-dim" },
          [game.league, game.venue || game.note].filter(Boolean).join(" · ")
        ),
        live
          ? h("span", { class: "lsp-badge is-live" }, "LIVE")
          : today && game.state === "upcoming" && h("span", { class: "lsp-badge" }, "TODAY")
      ),
      game.teams?.length
        ? game.teams.map((t, i) => {
            const other = game.teams[1 - i];
            const trailing = scores && Number(t.score) < Number(other.score);
            const c = bandColor(t.color);
            return h(
              "span",
              {
                key: t.id,
                class: `lsp-band${trailing ? " is-dim" : ""}`,
                style: { background: `linear-gradient(90deg,${c}eb 0%,${c}47 70%,${c}0d 100%)` }
              },
              h(Crest, { team: t }),
              h("b", null, t.short || t.name),
              follows.some((f) => f.teamKey === t.teamKey) && star,
              scores && h("strong", null, t.score)
            );
          })
        : h(
            "span",
            {
              class: "lsp-band lsp-band-solo",
              style: {
                background: `linear-gradient(90deg,${leagueColor(game.leagueId, game.league)},transparent)`
              }
            },
            h("b", null, game.title)
          ),
      h(
        "span",
        { class: "lsp-cfoot" },
        h("b", { class: live ? "lsp-livetext" : "" }, statusText(game, now, hide)),
        network && h("span", { class: "lsp-net" }, network)
      )
    ),
    game.state === "upcoming" && h(Bell, { game, ...controls })
  );
}

function Section({ title, mark, subtitle, games, action, ...card }) {
  if (!games.length) return null;
  return h(
    "section",
    { class: "lsp-section" },
    h(
      "header",
      { class: "lsp-shead" },
      mark,
      h("h3", null, title),
      subtitle && h("span", { class: "lsp-dim" }, subtitle),
      h("span", { class: "ltv-spacer" }),
      action
    ),
    h(
      "div",
      { class: "lsp-strip" },
      games.map((g) => h(GameCard, { key: g.id, game: g, ...card }))
    )
  );
}

function Hero({ games, hide, follows, open, now }) {
  const [index, setIndex] = useState(0);
  if (!games.length)
    return h("div", { class: "lsp-hero lsp-hero-empty" }, "No upcoming games to feature.");
  const game = games[Math.min(index, games.length - 1)];
  const scores = !hide && ["live", "final"].includes(game.state);
  const [a, b] = game.teams;
  const live = game.state === "live";
  const side = (t, right) =>
    h(
      "span",
      { class: `lsp-hside${right ? " is-right" : ""}` },
      h(Crest, { team: t, size: 50 }),
      h(
        "span",
        null,
        h("b", null, t.short || t.name, follows.some((f) => f.teamKey === t.teamKey) && star),
        !hide && t.record && h("small", null, t.record)
      )
    );
  const step = (d) => setIndex((index + d + games.length) % games.length);
  const left = bandColor(a.color);
  const right = bandColor(b.color);
  return h(
    "div",
    {
      class: "lsp-hero",
      style: {
        background: `linear-gradient(90deg,${left} 0%,${left}bf 35%,${left}73 50%,${right}73 50%,${right}bf 65%,${right} 100%)`
      }
    },
    h(
      "button",
      { type: "button", class: "lsp-herobtn", onClick: () => open(game) },
      h(
        "span",
        { class: "lsp-htop" },
        h(
          "span",
          { class: `lsp-hbadge${live ? " is-live" : ""}` },
          live ? "LIVE" : statusText(game, now, hide)
        ),
        h(Mark, { id: game.leagueId, name: game.league, size: 22 })
      ),
      h(
        "span",
        { class: "lsp-hmid" },
        side(a, false),
        h("span", { class: "lsp-hvs" }, scores ? `${a.score} – ${b.score}` : "AT"),
        side(b, true)
      ),
      h(
        "span",
        { class: "lsp-hfoot" },
        [game.league, game.venue, statusText(game, now, hide)].filter(Boolean).join(" · ")
      )
    ),
    games.length > 1 &&
      h(
        "span",
        { class: "lsp-pager" },
        h(IconButton, { icon: "back", label: "Previous game", onClick: () => step(-1) }),
        games.map((g, i) => h("i", { key: g.id, class: i === index ? "is-on" : "" })),
        h(IconButton, { icon: "next", label: "Next game", onClick: () => step(1) })
      )
  );
}

function Table({ leagueId, follows, expanded, toggle }) {
  const [table, setTable] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setTable(null);
    setFailed(false);
    leagueTable(leagueId, controller.signal)
      .then(setTable)
      .catch(() => !controller.signal.aborted && setFailed(true));
    return () => controller.abort();
  }, [leagueId]);
  const mine = (r) => follows.some((f) => f.teamKey === r.teamKey);
  const rows = !table
    ? []
    : expanded
      ? table.rows
      : table.rows.filter((r, i) => i < 3 || mine(r)).slice(0, 5);
  return h(
    "section",
    { class: `lsp-table${expanded ? " is-open" : ""}` },
    h(
      "header",
      { class: "lsp-shead" },
      h("h3", null, `${leagues[leagueId] || "League"} table`),
      h("span", { class: "ltv-spacer" }),
      table &&
        h(
          "button",
          { type: "button", class: "lsp-link", onClick: toggle },
          expanded ? "Top teams ‹" : "Full table ›"
        )
    ),
    failed && h("p", { class: "lsp-dim" }, "Table unavailable."),
    !table && !failed && h("p", { class: "lsp-dim" }, "Loading table…"),
    table &&
      h(
        "div",
        { class: "lsp-tscroll" },
        h(
          "table",
          null,
          h(
            "thead",
            null,
            h(
              "tr",
              null,
              h("th", null, "#"),
              h("th", null, "Team"),
              h("th"),
              table.columns.map((c) => h("th", { key: c }, c))
            )
          ),
          h(
            "tbody",
            null,
            rows.map((r) =>
              h(
                "tr",
                { key: r.teamKey },
                h("td", { class: "lsp-dim" }, r.rank),
                h(
                  "td",
                  null,
                  h(
                    "span",
                    { class: "lsp-tteam" },
                    h(Crest, { team: r, size: 16 }),
                    h("b", null, r.name)
                  )
                ),
                h("td", null, mine(r) && star),
                r.cells.map((c, i) => h("td", { key: i }, c || "–"))
              )
            )
          )
        )
      )
  );
}

function teamForm(games, teamKey) {
  return games
    .slice(0, 5)
    .map((g) => {
      const us = g.teams.find((t) => t.teamKey === teamKey);
      const them = g.teams.find((t) => t !== us);
      const d = Number(us?.score) - Number(them?.score);
      return d > 0 ? "W" : d < 0 ? "L" : "D";
    })
    .join(" ");
}

export function SportsHub({ api, bindBack, profile, getAccount, close, ...controls }) {
  const today = sportsDay();
  const now = useNow();
  const [date, setDate] = useState(today);
  const [league, setLeague] = useState("basketball/nba");
  const [region, setRegion] = useState("US");
  const [tab, setTab] = useState("My Sports");
  const [query, setQuery] = useState("");
  const [hide, setHide] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [reminder, setReminder] = useState("");
  const [tableLeague, setTableLeague] = useState("");
  const [tableOpen, setTableOpen] = useState(false);
  const origin = useRef(null);
  const game = data?.games.find((g) => g.id === selected);
  const personal = tab === "My Sports" || tab === "Following";
  const day = personal ? today : date;
  function leave() {
    setSelected(null);
    requestAnimationFrame(() => document.getElementById(origin.current)?.focus());
  }
  useEffect(() => {
    bindBack(game ? leave : null);
    return () => bindBack(null);
  }, [game]);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setError("");
    setData(null);
    async function board(id, from, to) {
      try {
        return await scoreboard(id, from, to, signal);
      } catch {
        if (!signal.aborted) setError("Some scoreboards are unavailable. Showing what loaded.");
        return [];
      }
    }
    async function games(context) {
      if (tab === "Networks") return [];
      if (!personal) return league ? board(league, date, date) : [];
      const ids = [...new Set((context.follows || []).map((f) => f.leagueId))].filter(
        hasScoreboard
      );
      // Followed leagues only, a few days back for results and the coming week.
      if (!ids.length) return league ? board(league, today, today) : [];
      const list = ids.slice(0, 4);
      const rows = await Promise.all(
        list.map((id) => board(id, shiftDay(today, -3), shiftDay(today, 6)))
      );
      return rows.flat();
    }
    const range = { from: day, to: day, region, channelsFrom: "" };
    loadSchedule(api, range, games, { match: (g) => sportsDay(g.start) === day })
      .then((result) => !signal.aborted && setData(result))
      .catch((e) => !signal.aborted && setError(e.message));
    return () => controller.abort();
  }, [league, date, region, refresh, tab === "Networks", personal]);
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
  const open = (g) => {
    origin.current = `tv-${g.id}`;
    setSelected(g.id);
  };
  const follows = data?.follows || [];
  const message = error && h("p", { role: "alert", class: "ltv-error" }, error);
  const alert =
    reminder &&
    h(
      "p",
      { role: "alert", class: "lsp-reminder" },
      h(Icon, { name: "bell", size: 16 }),
      " Starting soon: ",
      reminder,
      " ",
      button("Dismiss", () => setReminder(""), { class: "ltv-chip" })
    );
  if (game)
    return h(
      "div",
      { class: "ltv-page lsp lsp-game" },
      alert,
      message,
      h(Game, {
        key: game.id,
        game,
        games: data.games,
        api,
        hide,
        open: (g) => setSelected(g.id),
        close: leave,
        follow,
        follows,
        profile,
        getAccount,
        ...controls
      })
    );

  const needle = query.trim().toLowerCase();
  const all = (data?.games || []).filter((g) =>
    `${g.title} ${g.league} ${(g.broadcasts || []).join(" ")}`.toLowerCase().includes(needle)
  );
  const ahead = all
    .filter((g) => g.state !== "final" && g.end >= now - 3600000)
    .sort((a, b) => a.start - b.start);
  const card = { hide, follows, open, now, profile, getAccount };
  const pool = personal ? ahead.filter((g) => followed(g, follows)) : ahead;
  const featured = (pool.length ? pool : ahead)
    .filter((g) => g.teams?.length === 2)
    .sort((a, b) => (b.state === "live") - (a.state === "live") || a.start - b.start)
    .slice(0, 5);
  const tableId =
    tableLeague ||
    follows.map((f) => f.leagueId).find(hasTable) ||
    featured.map((g) => g.leagueId).find(hasTable) ||
    (hasTable(league) ? league : "");
  const tableLink = (id) =>
    hasTable(id) &&
    h(
      "button",
      {
        type: "button",
        class: "lsp-link",
        onClick: () => {
          setTableLeague(id);
          setTableOpen(true);
          document.querySelector(".lsp-table")?.scrollIntoView({ block: "nearest" });
        }
      },
      "Table ›"
    );
  const leagueSection = (id, games, subtitle) =>
    h(Section, {
      key: id || subtitle,
      title: leagues[id] || games[0]?.league || "Events",
      mark: h(Mark, { id, name: leagues[id] || games[0]?.league, size: 20 }),
      subtitle,
      games,
      action: tableLink(id),
      ...card
    });

  const sections = [];
  if (data && tab === "My Sports") {
    for (const f of follows.filter((f) => f.kind === "league")) {
      const games = ahead.filter((g) => g.leagueId === f.leagueId);
      sections.push(
        leagueSection(
          f.leagueId,
          games,
          `League you follow · ${plural(games.length, "game")} this week`
        )
      );
    }
    for (const f of follows.filter((f) => f.kind === "team")) {
      const mine = all.filter((g) => g.teams?.some((t) => t.teamKey === f.teamKey));
      const results = mine.filter((g) => g.state === "final").sort((a, b) => b.start - a.start);
      const next = mine.filter((g) => g.state !== "final").sort((a, b) => a.start - b.start);
      sections.push(
        h(Section, {
          key: f.id,
          title: f.short || f.name,
          mark: h(Crest, { team: f, size: 22 }),
          subtitle: hide ? "" : teamForm(results, f.teamKey),
          games: [...results.slice(0, 3).reverse(), ...next.slice(0, 3)],
          action: tableLink(f.leagueId),
          ...card
        })
      );
    }
    if (!follows.length)
      sections.push(
        leagueSection(league, ahead.slice(0, 30), "Follow a team or league on a game page")
      );
  }
  if (data && tab === "All Events") {
    const byLeague = new Map();
    for (const g of all) {
      if (!byLeague.has(g.leagueId)) byLeague.set(g.leagueId, []);
      byLeague.get(g.leagueId).push(g);
    }
    for (const [id, games] of byLeague)
      sections.push(leagueSection(id, games, plural(games.length, "event")));
  }

  return h(
    "div",
    { class: "ltv-page lsp" },
    alert,
    h(
      "header",
      { class: "ltv-head" },
      h(IconButton, { icon: "back", label: "Back to Live TV", onClick: close }),
      h("h1", { class: "ltv-title" }, "Sports"),
      h("span", { class: "ltv-spacer" }),
      h("b", { class: "ltv-clock" }, clock(now)),
      h(IconButton, { icon: "refresh", label: "Refresh", onClick: () => setRefresh(refresh + 1) })
    ),
    h(
      "div",
      { class: "lsp-bar" },
      h(
        "div",
        { class: "lsp-tabs", role: "tablist" },
        TABS.map((name) =>
          h(
            "button",
            {
              type: "button",
              key: name,
              role: "tab",
              "aria-selected": tab === name,
              onClick: () => setTab(name)
            },
            name
          )
        )
      ),
      h("span", { class: "ltv-spacer" }),
      tab !== "Networks" &&
        h(
          "label",
          { class: "lsp-search" },
          h("input", {
            type: "search",
            placeholder: "Search games, teams, leagues…",
            "aria-label": "Search games, teams, leagues",
            value: query,
            onInput: (e) => setQuery(e.target.value)
          }),
          h(Icon, { name: "search", size: 18 })
        ),
      h(IconButton, {
        icon: hide ? "eyeOff" : "eye",
        label: hide ? "Show scores" : "Hide scores",
        pressed: hide,
        onClick: () => setHide(!hide)
      })
    ),
    (tab === "All Events" || tab === "Networks") &&
      h(
        "div",
        { class: "lsp-filters" },
        choose(
          "Day (Eastern)",
          Array.from({ length: 15 }, (_, i) => {
            const d = shiftDay(today, i - 7);
            return [d, i === 7 ? "Today" : d];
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
        tab === "All Events" &&
          choose("Scoreboard", [["", "Guide only"], ...competitions], league, setLeague)
      ),
    message,
    !data && !error && h("p", { role: "status", class: "ltv-status" }, "Loading schedule…"),
    data &&
      (tab === "My Sports" || tab === "All Events") &&
      h(
        "div",
        { class: "lsp-top" },
        h(Hero, {
          key: `${tab}:${featured.map((g) => g.id).join()}`,
          games: featured,
          hide,
          follows,
          open,
          now
        }),
        tableId
          ? h(Table, {
              leagueId: tableId,
              follows,
              expanded: tableOpen,
              toggle: () => setTableOpen(!tableOpen)
            })
          : h(
              "section",
              { class: "lsp-table" },
              h("p", { class: "lsp-dim" }, "Follow a league to see its table.")
            )
      ),
    sections,
    data &&
      tab === "All Events" &&
      !sections.length &&
      h("p", { class: "ltv-status" }, "No events in this selection."),
    data &&
      tab === "Following" &&
      h(
        "div",
        { class: "lsp-follows" },
        follows.length
          ? follows.map((f) =>
              h(
                "div",
                { class: "lsp-follow", key: f.id },
                f.kind === "team"
                  ? h(Crest, { team: f, size: 36 })
                  : h(Mark, { id: f.leagueId, name: leagues[f.leagueId] || f.name, size: 36 }),
                h(
                  "span",
                  null,
                  h("b", null, f.kind === "team" ? f.name : leagues[f.leagueId] || f.name),
                  h(
                    "small",
                    { class: "lsp-dim" },
                    f.kind === "team" ? leagues[f.leagueId] || "Team" : "League"
                  )
                ),
                button(
                  "Unfollow",
                  () =>
                    follow(
                      { leagueId: f.leagueId, league: f.name },
                      f.kind === "team" ? f : null,
                      f
                    ),
                  { class: "ltv-chip" }
                )
              )
            )
          : h("p", { class: "ltv-status" }, "Follow a team or league from any game page.")
      ),
    data &&
      tab === "Networks" &&
      (data.networks.length
        ? h(
            "div",
            { class: "lsp-networks" },
            data.networks.map((n) =>
              h(
                "details",
                { key: n.name },
                h("summary", null, n.name),
                h(ChannelPicker, { api, matches: n.matches, state: "live", ...controls })
              )
            )
          )
        : h(
            "p",
            { class: "ltv-status" },
            date === today ? "No matched networks." : "Networks are available for today."
          ))
  );
}
