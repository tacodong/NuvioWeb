// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
import { leagues } from "./leagues.js";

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

export async function scoreboard(leagueId, from, to, signal, request = fetch) {
  if (
    !Object.hasOwn(leagues, leagueId) ||
    leagueId.startsWith("guide/") ||
    leagueId === "hockey/ahl"
  )
    throw new Error("Unsupported scoreboard");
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
/** Darkens bright team colours so white text stays legible on a band (desktop skin rule). */
export function bandColor(hex) {
  const m = /^#?([a-f\d]{6})$/i.exec(hex || "");
  if (!m) return "#2a3140";
  const rgb = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
  const lum = (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;
  const t = lum > 0.5 ? 0.5 : lum > 0.25 ? 0.25 : 0.08;
  const base = [11, 12, 16];
  return `#${rgb
    .map((c, i) =>
      Math.round(c + (base[i] - c) * t)
        .toString(16)
        .padStart(2, "0")
    )
    .join("")}`;
}

/** Local clock time that never breaks between the hour and AM/PM. */
export function startTime(game) {
  return new Date(game.start)
    .toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
    .replace(/\s/g, "\u00a0");
}

/** Card footer text: live detail, final date or local start. */
export function statusText(game, now = Date.now(), hide = false) {
  const time = startTime(game);
  const day =
    sportsDay(game.start) === sportsDay(now)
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

const stat = (row, ...names) => {
  const found = row.stats?.find((s) => names.includes(s.name));
  return found ? text(String(found.displayValue ?? found.value ?? "")) : "";
};

/** A league's standings as ranked rows, best first. Columns depend on what the feed carries. */
export async function leagueTable(leagueId, signal, request = fetch) {
  if (!Object.hasOwn(leagues, leagueId) || leagueId.startsWith("guide/"))
    throw new Error("Unsupported league");
  const url = new URL(`https://site.api.espn.com/apis/v2/sports/${leagueId}/standings`);
  const data = await publicFeed(url, signal, request);
  const entries = [data, ...(data.children || [])].flatMap((g) => g.standings?.entries || []);
  const points =
    entries.some((e) => e.stats?.some((s) => s.name === "points")) &&
    !entries.some((e) => e.stats?.some((s) => s.name === "winPercent"));
  const value = (e, name) => Number(e.stats?.find((s) => s.name === name)?.value) || 0;
  const sorted = [...entries]
    .filter((e) => e.team?.id && text(e.team.displayName))
    .sort((a, b) =>
      points
        ? value(b, "points") - value(a, "points") ||
          value(b, "pointDifferential") - value(a, "pointDifferential")
        : value(b, "winPercent") - value(a, "winPercent")
    );
  const rows = await Promise.all(
    sorted.map(async (e, i) => ({
      rank: i + 1,
      name: text(e.team.shortDisplayName || e.team.displayName),
      abbr: text(e.team.abbreviation, 12),
      color: /^[a-f\d]{6}$/i.test(e.team.color) ? `#${e.team.color}` : "#496884",
      teamKey: await sportsId("sports-team-family", leagueId, String(e.team.id)),
      cells: points
        ? [stat(e, "gamesPlayed"), stat(e, "pointDifferential"), stat(e, "points")]
        : [stat(e, "winPercent"), stat(e, "gamesBehind"), stat(e, "streak")]
    }))
  );
  sorted.forEach((e, i) => keepArtwork(rows[i].teamKey, e.team));
  return { columns: points ? ["GP", "GD", "PTS"] : ["PCT", "GB", "STRK"], rows };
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
