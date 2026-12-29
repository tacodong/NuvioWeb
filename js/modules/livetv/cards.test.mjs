import assert from "node:assert/strict";
import test from "node:test";
import { calmColors, splitColors } from "./cardColors.js";
import { hasScoreboard, leagues, leaguesOf, sportOf, sports } from "./leagues.js";
import {
  boardPlan,
  clearBoards,
  countdown,
  dayRows,
  gameName,
  leagueTable,
  leagueTeams,
  myRows,
  scoreboards,
  scoresOf,
  shortChannelName,
  timeline
} from "./sports.js";

const HOUR = 3600000;
const now = Date.parse("2026-01-15T18:00:00Z");
const game = (id, hours, state, extra = {}) => ({
  id,
  leagueId: "basketball/nba",
  title: id,
  start: now + hours * HOUR,
  end: now + (hours + 2.5) * HOUR,
  state,
  teams: [],
  ...extra
});

test("card colours stay in range, keep two like teams apart and turn grey into blue-grey", () => {
  const hex = /^#[\da-f]{6}$/;
  for (const pair of [splitColors, calmColors])
    for (const [a, b] of [
      ["#000000", "#ffffff"],
      ["#ffd400", "#c8102e"],
      ["#c8102e", "#c8102e"]
    ])
      assert.ok(
        pair(a, b)
          .flat()
          .every((c) => hex.test(c))
      );
  const [one, other] = calmColors("#c8102e", "#c8102e");
  assert.notEqual(one[0], other[0]);
  const [r, g, b] = calmColors("#808080", "#c8102e")[0][0].match(/[\da-f]{2}/g);
  assert.ok(b > r && b >= g);
});

test("every league belongs to a sport and a sport's list starts with what is followed", () => {
  assert.ok(Object.keys(leagues).every((id) => Object.hasOwn(sports, sportOf(id))));
  assert.equal(sportOf("mma/ufc"), "fighting");
  assert.equal(sportOf("rugby-league/3"), "rugby");
  assert.equal(leaguesOf("soccer", ["soccer/por.1"])[0], "soccer/por.1");
  assert.equal(leaguesOf("", ["gone/league"], "US")[0], "football/nfl");
  assert.equal(leaguesOf("", [], "UK")[0], "soccer/eng.1");
  assert.equal(hasScoreboard("guide/wwe"), false);
});

test("many follows get fewer days each, never more requests", async () => {
  const ids = Array.from({ length: 30 }, (_, i) => `l${i}`);
  const plan = boardPlan(ids, "2026-01-15");
  assert.equal(plan.length, 80);
  assert.equal(new Set(plan.map(([id]) => id)).size, 20);
  assert.deepEqual(plan.slice(19, 21), [
    ["l19", "2026-01-15"],
    ["l0", "2026-01-16"]
  ]);
  assert.equal(boardPlan(["a"], "2026-01-15").length, 10);
  let busy = 0;
  let most = 0;
  const result = await scoreboards(plan, null, async (id) => {
    most = Math.max(most, ++busy);
    await new Promise((resolve) => setTimeout(resolve, 1));
    busy--;
    if (id === "l1") throw new Error("down");
    return [{ id }];
  });
  assert.equal(most, 6);
  assert.equal(result.games.length, 19);
  assert.equal(result.failed, 4);
});

test("a scoreboard is kept for a while and asked for again after Refresh", async (t) => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return Response.json({ events: [] });
  });
  const plan = [["basketball/nba", "2026-01-15"]];
  await scoreboards(plan);
  await scoreboards(plan);
  assert.equal(calls, 1);
  clearBoards();
  await scoreboards(plan);
  assert.equal(calls, 2);
});

test("a row opens on the next game with its results behind it", () => {
  const list = [
    game("next", 5, "upcoming"),
    game("old", -48, "final"),
    game("last", -24, "final"),
    game("older", -72, "final")
  ];
  const row = timeline(list, 2, now);
  assert.deepEqual(
    row.games.map((g) => g.id),
    ["old", "last", "next"]
  );
  assert.equal(row.start, 2);
  assert.equal(timeline(list.slice(1), 5, now).start, 2);
});

test("My Sports shows today, the coming days, then each team and league", () => {
  const team = { teamKey: "lal" };
  const games = [
    game("mine", 2, "upcoming", { teams: [team, { teamKey: "x" }] }),
    game("other", 3, "upcoming"),
    game("live", -1, "live", { leagueId: "hockey/nhl" }),
    game("later", 50, "upcoming", { leagueId: "hockey/nhl" })
  ];
  const follows = [
    { id: "f1", kind: "league", leagueId: "hockey/nhl" },
    { id: "f2", kind: "team", leagueId: "basketball/nba", teamKey: "lal" }
  ];
  const rows = myRows(games, follows, now);
  assert.deepEqual(
    rows.map((r) => [r.key, r.games.map((g) => g.id)]),
    [
      ["today", ["live", "mine"]],
      ["next", ["later"]],
      ["f2", ["mine"]],
      ["f1", ["live", "later"]]
    ]
  );
  assert.deepEqual(
    dayRows([...games, game("done", -5, "final"), game("missed", -9, "upcoming")], now).map((r) => [
      r.title,
      r.games.length
    ]),
    [
      ["Live matches", 1],
      ["Upcoming events", 3],
      ["Finished", 2]
    ]
  );
});

test("cards name games the local way and hide or dim scores", () => {
  const teams = [
    { name: "Away", score: "101" },
    { name: "Home", score: "99" }
  ];
  const final = game("g", -5, "final", { teams });
  assert.equal(gameName(final), "Away at Home");
  assert.equal(gameName({ ...final, leagueId: "soccer/eng.1" }), "Away vs Home");
  assert.deepEqual(scoresOf(final), { left: "101", right: "99", loser: 1 });
  assert.equal(scoresOf(final, true), null);
  assert.equal(scoresOf({ ...final, state: "live" }).loser, -1);
  assert.equal(scoresOf({ ...final, state: "upcoming" }), null);
  assert.equal(countdown(now + 125 * 60000, now), "in 2 h 05");
  assert.equal(countdown(now + 49 * HOUR, now), "in 2 days");
  assert.equal(shortChannelName("US (ESPN+ 066) | NHL: A at B"), "ESPN+ 066");
  assert.equal(shortChannelName("UK: Sky Sports 1 FHD"), "Sky Sports 1");
});

test("tables keep their groups and only the columns the feed fills; teams come by name", async () => {
  const entry = (id, points, note) => ({
    team: { id, displayName: `Team ${id}` },
    note,
    stats: [
      { name: "points", value: points, displayValue: String(points) },
      { name: "wins", value: 1, displayValue: "1" }
    ]
  });
  const feed = {
    children: [
      { name: "Group A", standings: { entries: [entry(1, 3), entry(2, 9, { color: "#81D6AC" })] } },
      { name: "Group B", standings: { entries: [entry(3, 6)] } }
    ]
  };
  const table = await leagueTable("soccer/eng.1", null, async () => Response.json(feed));
  assert.deepEqual(table.columns, ["W", "PTS"]);
  assert.equal(table.main, "PTS");
  assert.deepEqual(
    table.groups.map((g) => [g.name, ...g.rows.map((r) => `${r.rank} ${r.name}`)]),
    [
      ["Group A", "1 Team 2", "2 Team 1"],
      ["Group B", "1 Team 3"]
    ]
  );
  assert.equal(table.groups[0].rows[0].zone, "#81D6AC");
  const teams = {
    sports: [{ leagues: [{ teams: [2, 1].map((id) => ({ team: entry(id).team })) }] }]
  };
  const list = await leagueTeams("soccer/eng.1", null, async (url) => {
    assert.match(String(url), /\/soccer\/eng\.1\/teams\?/);
    return Response.json(teams);
  });
  assert.deepEqual(
    list.map((t) => t.name),
    ["Team 1", "Team 2"]
  );
  assert.deepEqual(await leagueTeams("guide/wwe"), []);
});
