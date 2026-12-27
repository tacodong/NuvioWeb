// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
import test from "node:test";
import { AccessRequest } from "./access.js";
import assert from "node:assert/strict";
import { createClient } from "./api.js";
import {
  sportsDay,
  shiftDay,
  localStart,
  canReplay,
  copies,
  artwork,
  channelGroups,
  historyFor,
  loadSchedule,
  matchRow,
  mergeScores,
  parseEvent,
  scoreboard,
  sportsId,
  statusText
} from "./sports.js";
const league = "basketball/nba";
const day = "2026-02-01";
const range = { from: day, to: day, region: "US", channelsFrom: "" };
const event = {
  id: 123,
  date: "2026-02-02T02:00:00Z",
  name: "Blue at Gold",
  competitions: [
    {
      status: { type: { state: "in" } },
      competitors: ["Blue", "Gold"].map((name, i) => ({
        score: 10 + i,
        team: { id: i + 1, displayName: name, color: "223344" }
      })),
      broadcasts: [{ names: ["Sports", "Sports", "https://example.org"] }],
      geoBroadcasts: [{ media: { shortName: "Local" } }],
      venue: { fullName: "Arena" }
    }
  ]
};

test("Eastern schedule days, leap days and local date display", () => {
  assert.equal(sportsDay(Date.parse(event.date)), day);
  assert.equal(sportsDay(Date.parse("2026-07-01T04:00:00Z")), "2026-07-01");
  assert.equal(shiftDay("2024-03-01", -1), "2024-02-29");
  assert.ok(localStart(Date.parse(event.date)).length > 5);
});
test("scoreboard requests are anonymous, deduplicated and restricted to the catalog", async () => {
  let count = 0;
  const request = async (url, options) => {
    count++;
    assert.equal(url.origin, "https://site.api.espn.com");
    assert.equal(url.searchParams.get("dates"), "20260201");
    assert.equal(options.credentials, "omit");
    assert.equal(options.referrerPolicy, "no-referrer");
    assert.equal(options.redirect, "error");
    assert.equal(options.headers, undefined);
    return Response.json({
      events: [event, event, { ...event, id: 444, date: "2026-02-04T12:00:00Z" }]
    });
  };
  const rows = await scoreboard(league, day, day, null, request);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].venue, "Arena");
  assert.deepEqual(rows[0].broadcasts, ["Sports", "Local"]);
  for (const name of ["guide/boxing", "../elsewhere", "toString"])
    await assert.rejects(scoreboard(name, day, day, null, request));
  assert.equal(count, 1);
});
test("a multi-day span is fetched one day at a time and survives a failed day", async () => {
  const dates = [];
  const request = async (url) => {
    const d = url.searchParams.get("dates");
    dates.push(d);
    if (d === "20260202") return new Response("bad", { status: 400 });
    return Response.json({ events: d === "20260201" ? [event] : [] });
  };
  const rows = await scoreboard(league, "2026-01-31", "2026-02-03", null, request);
  assert.deepEqual(dates.sort(), ["20260131", "20260201", "20260202", "20260203"]);
  assert.equal(rows.length, 1);
  await assert.rejects(
    scoreboard(league, day, day, null, async () => new Response("x", { status: 400 }))
  );
});
test("matched rows contain only contractual fields, not scores or source metadata", async () => {
  const game = await parseEvent(event, league);
  assert.equal(game.state, "live");
  assert.equal(statusText(game, game.start, true), "Live");
  assert.equal(await sportsId("sports-league", league), "t7ChV-gtxWMM5JpB3-P6ke");
  const row = matchRow(game);
  assert.deepEqual(Object.keys(row), [
    "id",
    "leagueId",
    "title",
    "start",
    "end",
    "state",
    "teams",
    "broadcasts"
  ]);
  assert.deepEqual(Object.keys(row.teams[0]), ["name", "short", "nick", "location", "abbr"]);
  assert.match(row.id, /^[\w-]{22}$/);
  assert.equal(await parseEvent({ ...event, name: "https://example.org" }, league), null);
});
test("generation conflict restarts context once and keeps unmatched and guide games", async () => {
  const game = await parseEvent(event, league);
  let attempts = 0;
  const sizes = [];
  const client = {
    context: async () => ({ generation: ++attempts, guideEvents: [{ id: "guide", start: 0 }] }),
    match: async (body) => {
      sizes.push(body.games.length);
      if (body.generation === 1) throw Object.assign(new Error(), { status: 409 });
      return { matches: { 0: [{ copies: [{ id: "channel" }] }] } };
    }
  };
  const result = await loadSchedule(
    client,
    range,
    Array.from({ length: 101 }, (_, i) => ({ ...game, id: String(i) }))
  );
  assert.deepEqual(sizes, [100, 100, 1]);
  assert.equal(result.games.length, 102);
  assert.equal(result.games[0].id, "guide");
  assert.equal(copies(result.games[1].matches)[0].id, "channel");
  assert.deepEqual(result.games[2].matches, []);
});
test("channel copies and archive boundaries preserve playback choices", () => {
  const channel = { id: "one", archive: { start: 10, id: "programme" }, archiveUntil: 20 };
  assert.equal(copies([{ copies: [channel, channel, { id: "other" }] }]).length, 2);
  assert.deepEqual(
    [9, 10, 20, 21].map((now) => canReplay(channel, now)),
    [false, true, true, false]
  );
  assert.equal(canReplay({}), false);
});
test("overview limits results to earlier finals", async () => {
  const game = await parseEvent(event, league);
  const prior = { ...game, state: "final", start: game.start - 100 };
  const result = historyFor(game, [prior, game, { ...prior, start: game.start + 1 }]);
  assert.deepEqual(result.meetings, [prior]);
  assert.equal(result.form[1].results.length, 1);
});
test("profile-scoped context, match, follow and replay requests use the same-origin client", async () => {
  const calls = [];
  const id = await sportsId("sports-league", league);
  const client = createClient(() => "current", null, {
    origin: "https://example.org",
    profile: 3,
    request: async (path, options) => {
      calls.push({ path, ...options });
      if (path.includes("follows/")) return new Response(null, { status: 204 });
      return Response.json({ url: `/api/livetv/play/${id}/index.m3u8` });
    }
  });
  await client.context(range);
  await client.match({ ...range, games: [] });
  await client.follow(id, true);
  await client.follow(id, false);
  await client.playback("channel", "programme");
  assert.ok(
    calls[0].path.endsWith("sports/context?from=2026-02-01&to=2026-02-01&region=US&channelsFrom=")
  );
  assert.deepEqual(
    calls.map((c) => c.method),
    ["GET", "POST", "PUT", "DELETE", "POST"]
  );
  for (const call of calls.slice(0, 4)) {
    assert.equal(call.headers["X-Nuvio-Profile"], "3");
    assert.equal(call.headers.Authorization, "Bearer current");
  }
  assert.deepEqual(JSON.parse(calls[4].body), {
    channelId: "channel",
    mode: "catchup",
    programmeId: "programme"
  });
  assert.throws(() => client.follow("../bad", true));
});

test("access requests use native form submission and never accept review capabilities", () => {
  const nodes = [];
  function visit(node) {
    if (Array.isArray(node)) return node.forEach(visit);
    if (!node?.props) return;
    nodes.push(node);
    visit(node.props.children);
  }
  visit(AccessRequest());
  const form = nodes.find((n) => n.type === "form").props;
  assert.equal(form.action, "/request-access");
  assert.equal(form.method, "post");
  assert.equal(form.encType, "application/x-www-form-urlencoded");
  assert.deepEqual(
    nodes.filter((n) => n.props.name).map((n) => n.props.name),
    ["name", "contactEmail", "nuvioEmail", "note", "website"]
  );
});
test("fresh scores keep channel matches and never add games", async () => {
  const game = { ...(await parseEvent(event, league)), matches: [{ id: "m" }] };
  const merged = mergeScores(
    [game],
    [{ ...game, state: "final", matches: undefined }, { id: "x" }]
  );
  assert.equal(merged.length, 1);
  assert.equal(merged[0].state, "final");
  assert.deepEqual(merged[0].matches, [{ id: "m" }]);
  assert.equal(mergeScores([game], [])[0], game);
});
test("matched channels group under readable countries in match order", () => {
  const rows = [
    { id: "1", region: "US" },
    { id: "2", region: "" },
    { id: "3", region: "UK" },
    { id: "4", region: "US" },
    { id: "5", region: "NOT A CODE" }
  ];
  const groups = channelGroups(rows);
  assert.deepEqual(
    groups.map((g) => g.channels.map((c) => c.id)),
    [["1", "4"], ["2"], ["3"], ["5"]]
  );
  assert.equal(groups[1].title, "Game feeds");
  assert.equal(groups[3].title, "NOT A CODE");
});
test("crests come only from the feed's own image host", async () => {
  const withLogo = (logo) => ({
    ...event,
    competitions: event.competitions.map((c) => ({
      ...c,
      competitors: c.competitors.map((t) => ({ ...t, team: { ...t.team, logo } }))
    }))
  });
  artwork.clear();
  await parseEvent(withLogo("https://example.org/i/teamlogos/a.png"), league);
  assert.equal(artwork.size, 0);
  const game = await parseEvent(withLogo("https://a.espncdn.com/i/teamlogos/a.png"), league);
  assert.match(artwork.get(game.teams[0].teamKey), /^https:\/\/a\.espncdn\.com\/combiner\//);
});
