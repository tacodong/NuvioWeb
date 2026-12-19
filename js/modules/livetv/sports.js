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
async function competitor({ team, score, records }, leagueId) {
  if (!team?.id || !text(team.displayName)) return null;
  const key = String(team.id);
  return {
    name: text(team.displayName, 120),
    short: text(team.shortDisplayName || team.name || team.displayName),
    nick: text(team.nickname),
    location: text(team.location),
    abbr: text(team.abbreviation, 12),
    color: /^[a-f\d]{6}$/i.test(team.color) ? `#${team.color}` : "#496884",
    score: text(String(score?.displayValue ?? score ?? ""), 12),
    record: text(records?.[0]?.summary),
    id: await sportsId("sports-team", leagueId, key),
    teamKey: await sportsId("sports-team-family", leagueId, key)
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
        await Promise.all((round.competitors || []).slice(0, 2).map((c) => competitor(c, leagueId)))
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
  const url = new URL(
    panel
      ? "https://site.web.api.espn.com/apis/site/v2/sports/cricket/scorepanel"
      : `https://site.api.espn.com/apis/site/v2/sports/${leagueId}/scoreboard`
  );
  url.searchParams.set(
    "dates",
    [...new Set([from, to])].map((day) => day.replaceAll("-", "")).join("-")
  );
  url.searchParams.set("limit", "500");
  const data = await publicFeed(url, signal, request);
  const events = panel
    ? data.scores
        ?.flatMap((s) => s.events || [])
        .filter((e) => /^(Test|ODI|T20I)$/i.test(e.competitions?.[0]?.class?.generalClassCard))
    : data.events;
  if (!Array.isArray(events)) throw new Error("Schedule unavailable");
  const games = await Promise.all(events.slice(0, 500).map((e) => parseEvent(e, leagueId)));
  return [
    ...new Map(
      games
        .filter((g) => g && sportsDay(g.start) >= from && sportsDay(g.start) <= to)
        .map((g) => [g.id, g])
    ).values()
  ];
}

export async function loadSchedule(api, range, games) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const context = await api.context(range);
    const matches = {};
    try {
      for (let offset = 0; offset < games.length; offset += 100) {
        const batch = games.slice(offset, offset + 100).map(matchRow);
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
export async function standings(game, signal, request = fetch) {
  if (!Object.hasOwn(leagues, game.leagueId)) throw new Error("Unsupported league");
  const url = new URL(`https://site.api.espn.com/apis/v2/sports/${game.leagueId}/standings`);
  const data = await publicFeed(url, signal, request);
  const entries = [data, ...(data.children || [])].flatMap(
    (group) => group.standings?.entries || []
  );
  return game.teams.flatMap((team) => {
    const row = entries.find((entry) => entry.team?.displayName === team.name);
    if (!row) return [];
    const stats = row.stats
      .filter((stat) =>
        ["rank", "wins", "losses", "ties", "points", "playoffSeed"].includes(stat.name)
      )
      .map(
        (stat) =>
          `${text(stat.abbreviation || stat.name)} ${text(String(stat.displayValue || stat.value))}`
      );
    return stats.length ? [`${team.name}: ${stats.join(" · ")}`] : [];
  });
}
