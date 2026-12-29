// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
import { hasScoreboard, leagues, sportOf } from "./leagues.js";

const calendar = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  year: "numeric",
  month: "2-digit",
  day: "2-digit"
});
export function sportsDay(time = Date.now()) {
  const values = Object.fromEntries(calendar.formatToParts(time).map((p) => [p.type, p.value]));
  return `${values.year}-${values.month}-${values.day}`;
}
export function shiftDay(day, offset) {
  return new Date(Date.parse(`${day}T00:00:00Z`) + offset * 86400000).toISOString().slice(0, 10);
}
export function localStart(ms) {
  return new Date(ms).toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short"
  });
}
export function canReplay(copy, now = Date.now()) {
  return Boolean(copy.archive?.id && copy.archive.start <= now && now <= copy.archiveUntil);
}
export function copies(matches = []) {
  return [...new Map(matches.flatMap((m) => m.copies).map((copy) => [copy.id, copy])).values()];
}
export async function sportsId(...parts) {
  const bytes = new TextEncoder().encode(JSON.stringify(parts));
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return btoa(String.fromCharCode(...new Uint8Array(hash)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .slice(0, 22);
}
function text(value, max = 90) {
  if (typeof value !== "string" || /:\/\/|(?:^|\s)\/\/|\bwww\./i.test(value)) return "";
  return value
    .replace(/\p{Cc}/gu, " ")
    .trim()
    .slice(0, max);
}

/** Crests and league marks from the public feed, keyed by teamKey or leagueId. */
export const artwork = new Map();
function keepArtwork(key, source) {
  const list = source?.logos || [];
  const dark = source?.logoDark || list.find((l) => l.rel?.includes("dark"))?.href;
  for (const href of [dark, source?.logo, list[0]?.href]) {
    // Only the feed's own image host, resized there so a card never pulls a 500px file.
    const path = /^https:\/\/a\.espncdn\.com(\/i\/[\w./-]+\.png)$/i.exec(href || "")?.[1];
    if (!path) continue;
    artwork.set(key, `https://a.espncdn.com/combiner/i?img=${path}&w=160&h=160`);
    return;
  }
}

async function competitor({ team, score, records, linescores }, leagueId) {
  if (!team?.id || !text(team.displayName)) return null;
  const key = String(team.id);
  const teamKey = await sportsId("sports-team-family", leagueId, key);
  keepArtwork(teamKey, team);
  return {
    name: text(team.displayName, 120),
    short: text(team.shortDisplayName || team.name || team.displayName),
    nick: text(team.nickname),
    location: text(team.location),
    abbr: text(team.abbreviation, 12),
    color: /^[a-f\d]{6}$/i.test(team.color) ? `#${team.color}` : "#496884",
    score: text(String(score?.displayValue ?? score ?? ""), 12),
    record: text(records?.[0]?.summary),
    periods: (linescores || [])
      .slice(0, 20)
      .map((l) => text(String(l.displayValue ?? l.value ?? ""), 6)),
    id: await sportsId("sports-team", leagueId, key),
    teamKey
  };
}
export async function parseEvent(event, leagueId) {
  const round = event.competitions?.[0];
  const start = Date.parse(event.date || round?.date);
  const title = text(event.name || event.shortName, 180);
  if (!event.id || !title || !Number.isFinite(start) || !round) return null;
  const status = round.status?.type || event.status?.type || {};
  const state = /CANCEL|POSTPON|SUSPEND/.test(status.name)
    ? "off"
    : { pre: "upcoming", in: "live", post: "final" }[status.state] || "upcoming";
  const sport = leagueId.split("/")[0];
  const individual = ["golf", "racing", "mma", "tennis"].includes(sport);
  const teams = individual
    ? []
    : (
        await Promise.all(
          // North American listings read "Away at Home"; soccer keeps the feed's home-first order.
          [...(round.competitors || [])]
            .slice(0, 2)
            .sort((a, b) =>
              sport === "soccer" ? 0 : (b.homeAway === "away") - (a.homeAway === "away")
            )
            .map((c) => competitor(c, leagueId))
        )
      ).filter(Boolean);
  if (!individual && teams.length !== 2) return null;
  const networks = [
    ...(round.broadcasts || []).flatMap((b) => b.names || []),
    ...(round.geoBroadcasts || []).map((b) => b.media?.shortName)
  ];
  const duration =
    {
      soccer: 120,
      football: 195,
      basketball: 150,
      hockey: 160,
      baseball: 185,
      cricket: 480,
      tennis: 600
    }[sport] || 180;
  const end = Date.parse(event.endDate);
  return {
    id: await sportsId("sports-event", leagueId, String(event.id)),
    leagueId,
    league: leagues[leagueId],
    title,
    start,
    end: end > start && end - start <= 15 * 86400000 ? end : start + duration * 60000,
    state,
    detail: text(status.shortDetail),
    note: text(round.notes?.[0]?.headline, 180),
    venue: text(round.venue?.fullName, 120),
    teams,
    broadcasts: [...new Set(networks.map((n) => text(n, 80)).filter(Boolean))].slice(0, 32)
  };
}

// The matcher rejects extra fields, including scores and provider identifiers.
export function matchRow({ id, leagueId, title, start, end, state, teams, broadcasts }) {
  return {
    id,
    leagueId,
    title,
    start,
    end,
    state,
    teams: teams.map(({ name, short, nick, location, abbr }) => ({
      name,
      short,
      nick,
      location,
      abbr
    })),
    broadcasts
  };
}

async function publicFeed(url, signal, request) {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  const timeout = setTimeout(cancel, 10000);
  if (signal?.aborted) cancel();
  signal?.addEventListener("abort", cancel, { once: true });
  try {
    const response = await request(url, {
      method: "GET",
      credentials: "omit",
      redirect: "error",
      referrerPolicy: "no-referrer",
      signal: controller.signal
    });
    if (!response.ok) throw new Error("Schedule unavailable");
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let size = 0,
      raw = "";
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 6 * 1024 * 1024) {
        cancel();
        throw new Error("Schedule too large");
      }
      raw += decoder.decode(value, { stream: true });
    }
    return JSON.parse(raw + decoder.decode());
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", cancel);
  }
}
export async function scoreboard(leagueId, from, to, signal, request = fetch) {
  if (!hasScoreboard(leagueId)) throw new Error("Unsupported scoreboard");
  const panel = leagueId === "cricket/panel";
  // The public feed rejects multi-day ranges, so a span is fetched one day at a time
  // (at most 15 days, four requests in flight).
  const days = [];
  for (let day = from; day <= to && days.length < 15; day = shiftDay(day, 1)) days.push(day);
  const pages = [];
  for (let i = 0; i < days.length; i += 4) {
    pages.push(
      ...(await Promise.allSettled(
        days.slice(i, i + 4).map((day) => {
          const url = new URL(
            panel
              ? "https://site.web.api.espn.com/apis/site/v2/sports/cricket/scorepanel"
              : `https://site.api.espn.com/apis/site/v2/sports/${leagueId}/scoreboard`
          );
          url.searchParams.set("dates", day.replaceAll("-", ""));
          url.searchParams.set("limit", "500");
          return publicFeed(url, signal, request);
        })
      ))
    );
    if (signal?.aborted) throw new Error("Aborted");
  }
  const loaded = pages.filter((p) => p.status === "fulfilled").map((p) => p.value);
  if (!loaded.length) throw pages[0]?.reason || new Error("Schedule unavailable");
  if (!panel) keepArtwork(leagueId, loaded.find((d) => d.leagues?.[0]?.logos)?.leagues[0]);
  const events = loaded.flatMap((data) =>
    panel
      ? (data.scores || [])
          .flatMap((s) => s.events || [])
          .filter((e) => /^(Test|ODI|T20I)$/i.test(e.competitions?.[0]?.class?.generalClassCard))
      : data.events || []
  );
  const games = await Promise.all(events.slice(0, 1500).map((e) => parseEvent(e, leagueId)));
  return [
    ...new Map(
      games
        .filter((g) => g && sportsDay(g.start) >= from && sportsDay(g.start) <= to)
        .map((g) => [g.id, g])
    ).values()
  ];
}

/**
 * Which scoreboard days to ask for when several leagues share a page: the days nearest today for every
 * league first, so a long list of follows gets fewer days each instead of more requests.
 */
export function boardPlan(ids, today, { back = 3, ahead = 6, leagues = 20, requests = 80 } = {}) {
  const days = [0];
  for (let i = 1; i <= Math.max(back, ahead); i++) {
    if (i <= ahead) days.push(i);
    if (i <= back) days.push(-i);
  }
  return days
    .flatMap((offset) => ids.slice(0, leagues).map((id) => [id, shiftDay(today, offset)]))
    .slice(0, requests);
}

const boards = new Map();
/** Forgets kept scoreboards, for Refresh. */
export const clearBoards = () => boards.clear();
/** One league's day, kept for a short while so moving between pages does not ask again. */
async function keptBoard(id, day, _, signal) {
  const key = `${id} ${day}`;
  const kept = boards.get(key);
  const age = day >= shiftDay(sportsDay(), -1) && day <= sportsDay() ? 45000 : 600000;
  if (kept && Date.now() - kept.at < age) return kept.games;
  const games = await scoreboard(id, day, day, signal);
  if (boards.size > 400) boards.clear();
  boards.set(key, { at: Date.now(), games });
  return games;
}
/** Loads `[league, day]` pairs, at most six requests at a time; a failed one is only counted. */
export async function scoreboards(plan, signal, load = keptBoard) {
  const queue = [...plan];
  const games = new Map();
  let failed = 0;
  async function work() {
    while (queue.length && !signal?.aborted) {
      const [id, day] = queue.shift();
      try {
        for (const g of await load(id, day, day, signal)) games.set(g.id, g);
      } catch {
        failed++;
      }
    }
  }
  await Promise.all(Array.from({ length: 6 }, work));
  return { games: [...games.values()], failed };
}

/**
 * `games` may be a list or a loader that receives the first context (for its follows).
 * Only games accepted by `match` are sent to the matcher; the rest keep an empty match list.
 */
export async function loadSchedule(api, range, games, { match = () => true } = {}) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const context = await api.context(range);
    if (typeof games === "function") games = await games(context);
    const matchable = games.filter(match);
    const matches = {};
    try {
      for (let offset = 0; offset < matchable.length; offset += 100) {
        const batch = matchable.slice(offset, offset + 100).map(matchRow);
        const response = await api.match({
          ...range,
          generation: context.generation,
          games: batch
        });
        Object.assign(matches, response.matches);
      }
      const schedule = games.map((game) => ({ ...game, matches: matches[game.id] || [] }));
      return {
        ...context,
        games: [...schedule, ...context.guideEvents].sort((a, b) => a.start - b.start)
      };
    } catch (error) {
      if (attempt || error.status !== 409) throw error;
    }
  }
}

export function historyFor(game, results) {
  const prior = results
    .filter((row) => row.state === "final" && row.start < game.start)
    .sort((a, b) => b.start - a.start);
  const has = (row, team) => row.teams.some((other) => other.teamKey === team.teamKey);
  return {
    meetings: prior.filter((row) => game.teams.every((team) => has(row, team))).slice(0, 5),
    form: game.teams.map((team) => ({
      team,
      results: prior.filter((row) => has(row, team)).slice(0, 5)
    }))
  };
}

/** Local clock time that never breaks between the hour and AM/PM. */
export function startTime(game) {
  return new Date(game.start)
    .toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
    .replace(/\s/g, "\u00a0");
}

/** The day where the viewer is; the feed's own days are Eastern. */
export const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();

/** Card footer text: live detail, final date or local start. */
export function statusText(game, now = Date.now(), hide = false) {
  const time = startTime(game);
  const day = sameDay(game.start, now)
    ? "Today"
    : new Date(game.start).toLocaleDateString(undefined, {
        weekday: "short",
        day: "numeric",
        month: "short"
      });
  if (game.state === "live") return hide ? "Live" : game.detail || "Live";
  if (game.state === "final") return `Final · ${day}`;
  if (game.state === "off") return game.detail || "Postponed";
  return `${day} ${time}`;
}

const stat = (row, names) => row.stats?.find((s) => names.includes(s.name));
const POINTS = [
  ["GP", "gamesPlayed"],
  ["W", "wins", "gamesWon"],
  ["D", "ties", "gamesDrawn"],
  ["L", "losses", "gamesLost"],
  ["OTL", "otLosses"],
  ["GD", "pointDifferential", "pointsDifference"],
  ["PTS", "points"]
];
const PERCENT = [
  ["W", "wins"],
  ["L", "losses"],
  ["T", "ties"],
  ["PCT", "winPercent"],
  ["GB", "gamesBehind"],
  ["DIFF", "pointDifferential"],
  ["STRK", "streak"]
];

/**
 * A league's standings: one group per conference or stage, best first, with the columns the feed carries.
 * `main` is the column that decides the order.
 */
export async function leagueTable(leagueId, signal, request = fetch) {
  if (!Object.hasOwn(leagues, leagueId) || leagueId.startsWith("guide/"))
    throw new Error("Unsupported league");
  const url = new URL(`https://site.api.espn.com/apis/v2/sports/${leagueId}/standings`);
  const data = await publicFeed(url, signal, request);
  const parts = [data, ...(data.children || [])]
    .map((g) => ({
      name: text(g.name),
      entries: (g.standings?.entries || []).filter((e) => e.team?.id && text(e.team.displayName))
    }))
    .filter((g) => g.entries.length);
  const all = parts.flatMap((g) => g.entries);
  const points =
    /^(soccer|rugby|hockey)$/.test(sportOf(leagueId)) || !all.some((e) => stat(e, ["winPercent"]));
  const shown = (e, names) => text(String(stat(e, names)?.displayValue ?? ""));
  const columns = (points ? POINTS : PERCENT).filter(([label, ...names]) =>
    all.some((e) => shown(e, names) && (label !== "T" || shown(e, names) !== "0"))
  );
  const main = points ? "PTS" : "PCT";
  const value = (e, name) => Number(stat(e, [name])?.value) || 0;
  const order = (a, b) =>
    (value(a, "rank") || 999) - (value(b, "rank") || 999) ||
    (points
      ? value(b, "points") - value(a, "points") ||
        value(b, "pointDifferential") - value(a, "pointDifferential")
      : value(b, "winPercent") - value(a, "winPercent")) ||
    value(a, "playoffSeed") - value(b, "playoffSeed");
  const groups = await Promise.all(
    parts.map(async ({ name, entries }) => ({
      name,
      rows: await Promise.all(
        entries.sort(order).map(async (e, i) => {
          const teamKey = await sportsId("sports-team-family", leagueId, String(e.team.id));
          keepArtwork(teamKey, e.team);
          return {
            rank: i + 1,
            name: text(e.team.displayName, 120),
            short: text(e.team.shortDisplayName || e.team.displayName),
            abbr: text(e.team.abbreviation, 12),
            color: /^[a-f\d]{6}$/i.test(e.team.color) ? `#${e.team.color}` : "#496884",
            teamKey,
            zone: /^#[a-f\d]{6}$/i.test(e.note?.color) ? e.note.color : "",
            cells: columns.map(([, ...names]) => shown(e, names))
          };
        })
      )
    }))
  );
  return {
    columns: columns.map(([label]) => label),
    main,
    groups,
    rows: groups.flatMap((g) => g.rows)
  };
}

/** A league's teams to follow, by name. */
export async function leagueTeams(leagueId, signal, request = fetch) {
  if (!hasScoreboard(leagueId)) return [];
  // The other host can answer with a cached copy that browsers may not read.
  const url = `https://site.web.api.espn.com/apis/site/v2/sports/${leagueId}/teams?limit=1000`;
  const data = await publicFeed(url, signal, request);
  const list = data.sports?.[0]?.leagues?.[0]?.teams || [];
  const teams = await Promise.all(list.map(({ team }) => competitor({ team }, leagueId)));
  return teams.filter(Boolean).sort((a, b) => a.name.localeCompare(b.name));
}

/** Newer scores for games already on screen; channel matches and unknown games stay as they were. */
export function mergeScores(games, fresh) {
  const latest = new Map(fresh.map((g) => [g.id, g]));
  return games.map((g) => (latest.has(g.id) ? { ...latest.get(g.id), matches: g.matches } : g));
}

const regionNames = new Intl.DisplayNames(undefined, { type: "region", fallback: "none" });
const languageNames = new Intl.DisplayNames(undefined, { type: "language", fallback: "none" });
export function regionName(code) {
  const name = (names, value) => {
    try {
      return names.of(value) || "";
    } catch {
      return "";
    }
  };
  if (!code) return "";
  const lang = /^lang:(.+)$/.exec(code)?.[1];
  if (lang) return name(languageNames, lang) || "Other channels";
  return (code.length === 2 && name(regionNames, code === "UK" ? "GB" : code)) || code;
}

/** Matched channels under their country, best match first; feeds without one are the game's own. */
export function channelGroups(rows) {
  const groups = new Map();
  for (const row of rows) {
    const title = regionName(row.region) || "Game feeds";
    if (!groups.has(title)) groups.set(title, []);
    groups.get(title).push(row);
  }
  return [...groups].map(([title, channels]) => ({ title, channels }));
}

/** The channel's own name without its country, group and quality marks: "US (ESPN+ 066) | NHL" is "ESPN+ 066". */
export function shortChannelName(name = "") {
  const n = name.split(" | ")[0].trim();
  return (
    (/^[A-Z]{2,3}\s*\((.+)\)$/.exec(n)?.[1] || n)
      .replace(/^(?:[A-Z]{2,3}|VIP)\s*[:|]\s*/, "")
      .replace(/\s+(?:SD|HD|FHD|UHD|4K|HEVC|H265|50FPS|60FPS)$/i, "")
      .trim() || name.trim()
  );
}

/** "in 2 h 05", for a game that hasn't started. */
export function countdown(start, now) {
  const minutes = Math.max(0, Math.round((start - now) / 60000));
  if (minutes < 60) return `in ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `in ${hours} h ${String(minutes % 60).padStart(2, "0")}`;
  const days = Math.floor(hours / 24);
  return `in ${days} day${days === 1 ? "" : "s"}`;
}

/** The scores on a card, or null; `loser` is the side that lost a finished game. */
export function scoresOf(game, hide) {
  const [a, b] = game.teams || [];
  if (hide || !b || !a.score || !b.score || !["live", "final"].includes(game.state)) return null;
  // A cricket score names its overs, which only the game's page has room for.
  const short = (t) => t.score.replace(/\s*\([^)]*\bov\b[^)]*\)/, "");
  const lead = game.state === "final" ? Number(a.score) - Number(b.score) : 0;
  return { left: short(a), right: short(b), loser: lead > 0 ? 1 : lead < 0 ? 0 : -1 };
}
export const homeFirst = (game) => sportOf(game.leagueId) === "soccer";
/** "Away at Home"; a card has room for the `short` names only. */
export const gameName = (game, name = "name") =>
  game.teams?.length === 2
    ? game.teams.map((t) => t[name] || t.name).join(homeFirst(game) ? " vs " : " at ")
    : game.title;

/** A row in date order that opens on the game that's on or next; results stay to its left. */
export function timeline(games, results, now) {
  const over = (g) =>
    g.state === "final" ||
    (g.state === "off" && g.start < now) ||
    (g.state === "upcoming" && g.start < now - 3 * 3600000);
  const sorted = [...games].sort((a, b) => a.start - b.start);
  const past = sorted.filter(over).slice(-results);
  const ahead = sorted.filter((g) => !over(g));
  return { games: [...past, ...ahead], start: ahead.length ? past.length : past.length - 1 };
}

/** My Sports: what is on now or today, the coming days, then a row per followed team and league. */
export function myRows(all, follows, now) {
  const mine = all.filter((g) =>
    follows.some((f) =>
      f.kind === "league"
        ? f.leagueId === g.leagueId
        : g.teams?.some((t) => t.teamKey === f.teamKey)
    )
  );
  const next = mine
    .filter((g) => g.state === "live" || (g.state === "upcoming" && g.start > now - 3 * 3600000))
    .sort((a, b) => (b.state === "live") - (a.state === "live") || a.start - b.start);
  const isToday = (g) => g.state === "live" || sameDay(g.start, now);
  const row = (f) => {
    const own = all.filter((g) =>
      f.kind === "league"
        ? g.leagueId === f.leagueId
        : g.teams?.some((t) => t.teamKey === f.teamKey)
    );
    return { key: f.id, follow: f, ...timeline(own, f.kind === "league" ? 16 : 5, now) };
  };
  return [
    { key: "today", title: "Live and today", games: next.filter(isToday), start: 0 },
    {
      key: "next",
      title: "Upcoming",
      games: next.filter((g) => !isToday(g)).slice(0, 24),
      start: 0
    },
    ...follows.filter((f) => f.kind === "team").map(row),
    ...follows.filter((f) => f.kind === "league").map(row)
  ].filter((r) => r.games.length);
}

/** All Events for one day, as Nuvio+IPTV groups it. */
export function dayRows(games, now) {
  const long = (g) => g.end - g.start > 86400000;
  const ended = (g) => g.state !== "live" && (g.state !== "upcoming" || g.end < now);
  const soon = (g) => g.state === "upcoming" && !ended(g);
  const by = (title, keep) => ({ key: title, title, games: games.filter(keep), start: 0 });
  return [
    by("Live matches", (g) => g.state === "live"),
    by("This week", (g) => soon(g) && long(g)),
    by("Upcoming events", (g) => soon(g) && !long(g)),
    by("Finished", ended)
  ].filter((r) => r.games.length);
}
