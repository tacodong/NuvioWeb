// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
import assert from "node:assert/strict";
import test from "node:test";
import {
  HOUR,
  MINUTE,
  SLOT,
  chunks,
  favoriteChannels,
  guideWindow,
  minutesLeft,
  normalizeGuide,
  nowNext,
  place,
  progress,
  pushRecent,
  readRecent,
  slots
} from "./epg.js";
import { createClient } from "./api.js";
import { bandColor, leagueTable, statusText } from "./sports.js";

const base = Date.UTC(2026, 11, 20, 4, 0);

test("guide windows align to half hours and never exceed twelve hours", () => {
  const now = base + 17 * MINUTE;
  assert.deepEqual(guideWindow(now), { from: base, to: base + 4 * HOUR });
  assert.deepEqual(guideWindow(now, { back: 1, hours: 6, shift: -2 }), {
    from: base - SLOT - 2 * HOUR,
    to: base - SLOT + 4 * HOUR
  });
  const wide = guideWindow(now, { hours: 30 });
  assert.equal(wide.to - wide.from, 12 * HOUR);
  assert.equal(slots({ from: base, to: base + 2 * HOUR }).length, 4);
});

test("now/next, progress and minutes left follow the programme clock", () => {
  const guide = normalizeGuide({
    a: [
      { id: "2", title: "Later", start: base + HOUR, end: base + 2 * HOUR },
      { id: "1", title: "Now", start: base, end: base + HOUR },
      { id: "bad", title: "Broken", start: base, end: base }
    ]
  });
  assert.deepEqual(
    guide.a.map((p) => p.id),
    ["1", "2"]
  );
  const at = base + 15 * MINUTE;
  const { now, next } = nowNext(guide.a, at);
  assert.equal(now.id, "1");
  assert.equal(next.id, "2");
  assert.equal(progress(now, at), 0.25);
  assert.equal(minutesLeft(now, at), 45);
  assert.deepEqual(nowNext(guide.a, base - 1), { now: null, next: guide.a[0] });
  assert.deepEqual(nowNext([], at), { now: null, next: null });
  assert.equal(progress(now, base + 2 * HOUR), 1);
});

test("blocks are clipped to the window and placed by pixels per hour", () => {
  const win = { from: base, to: base + 2 * HOUR };
  assert.deepEqual(place({ start: base - HOUR, end: base + 30 * MINUTE }, win, 216), {
    left: 0,
    width: 108,
    clipped: true
  });
  assert.deepEqual(place({ start: base + HOUR, end: base + 3 * HOUR }, win, 216), {
    left: 216,
    width: 216,
    clipped: false
  });
  assert.equal(place({ start: base + 3 * HOUR, end: base + 4 * HOUR }, win, 216), null);
  assert.deepEqual(
    chunks([1, 2, 3, 4, 5], 2).map((c) => c.length),
    [2, 2, 1]
  );
});

test("recently watched is per profile, de-duplicated, capped and storage-safe", () => {
  const data = new Map();
  const storage = {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v)
  };
  pushRecent(storage, 1, { id: "a", name: "A", url: "secret" });
  pushRecent(storage, 1, { id: "b", name: "B" });
  const list = pushRecent(storage, 1, { id: "a", name: "A" }, 2);
  assert.deepEqual(
    list.map((r) => r.id),
    ["a", "b"]
  );
  assert.equal("url" in readRecent(storage, 1)[0], false);
  assert.deepEqual(readRecent(storage, 2), []);
  data.set("livetv:recent:3", "{bad json");
  assert.deepEqual(readRecent(storage, 3), []);
  const full = {
    getItem: () => null,
    setItem: () => {
      throw new Error("full");
    }
  };
  assert.equal(pushRecent(full, 1, { id: "x" }).length, 1);
});

test("favourite channel details are cached per profile and follow the server's IDs", () => {
  const data = new Map();
  const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  const ids = new Set(["a", "b"]);
  assert.deepEqual(favoriteChannels(storage, 1, ids), []);
  favoriteChannels(storage, 1, ids, [
    { id: "a", name: "A", url: "secret" },
    { id: "z", name: "Z" }
  ]);
  assert.deepEqual(favoriteChannels(storage, 1, ids), [{ id: "a", name: "A" }]);
  assert.deepEqual(favoriteChannels(storage, 1, new Set(["b"])), []);
  assert.deepEqual(favoriteChannels(storage, 1, ids), []);
  assert.deepEqual(favoriteChannels(storage, 2, ids), []);
});

test("guide and favourites requests are bounded and profile-scoped", async () => {
  const calls = [];
  const client = createClient(() => "t", null, {
    origin: "https://example.org",
    profile: 7,
    request: async (url, opts) => {
      calls.push({ url, ...opts });
      if (url.includes("/logo/")) return new Response(new Blob(["png"]));
      return opts.method === "GET" ? Response.json({}) : new Response(null, { status: 204 });
    }
  });
  await client.guide(["a", "b"], 1, 2);
  await client.favorite("x/y", true);
  await client.favorite("x", false);
  await client.channels("", "news");
  assert.equal(calls[0].url, "/api/livetv/guide?channelIds=a%2Cb&from=1&to=2");
  assert.equal(calls[0].headers["X-Nuvio-Profile"], undefined);
  assert.equal(calls[1].url, "/api/livetv/favorites/x%2Fy");
  assert.equal(calls[1].method, "PUT");
  assert.equal(calls[1].headers["X-Nuvio-Profile"], "7");
  assert.equal(calls[2].method, "DELETE");
  assert.equal(calls[3].url, "/api/livetv/channels?q=news");
  const logo = await client.logo("/api/livetv/logo/0123456789abcdefghij_-");
  assert.equal(calls[4].url, "/api/livetv/logo/0123456789abcdefghij_-");
  assert.equal(calls[4].headers.Authorization, "Bearer t");
  assert.ok(logo instanceof Blob);
  for (const bad of ["https://example.org/x.png", "/api/livetv/logo/../sources", null])
    assert.throws(() => client.logo(bad), /Invalid logo/);
  assert.throws(() => client.guide([], 1, 2), /Invalid/);
  assert.throws(() => client.guide(["a"], 0, 13 * HOUR), /Invalid/);
  assert.throws(() => client.guide(Array(201).fill("a"), 0, 1), /Invalid/);
});

test("sports cards darken bright team colours and describe the game state", () => {
  assert.equal(bandColor("#000000"), "#010101");
  assert.equal(bandColor("ffffff"), "#858688");
  assert.equal(bandColor("nope"), "#2a3140");
  const game = { start: base, state: "final", detail: "Final" };
  assert.match(statusText(game, base + 3 * 86400000), /^Final · /);
  assert.equal(statusText({ ...game, state: "live", detail: "Q3 4:12" }, base), "Q3 4:12");
  assert.equal(statusText({ ...game, state: "live", detail: "Q3 4:12" }, base, true), "Live");
  assert.match(statusText({ ...game, state: "upcoming" }, base), /^Today /);
});

test("league tables rank by win percentage or points", async () => {
  const entry = (id, name, stats) => ({
    team: { id, displayName: name, abbreviation: name.slice(0, 3).toUpperCase(), color: "112233" },
    stats
  });
  const feed = {
    children: [
      {
        standings: {
          entries: [
            entry(1, "Low", [
              { name: "winPercent", value: 0.2, displayValue: ".200" },
              { name: "streak", displayValue: "L2" }
            ]),
            entry(2, "High", [
              { name: "winPercent", value: 0.9, displayValue: ".900" },
              { name: "gamesBehind", displayValue: "-" }
            ])
          ]
        }
      }
    ]
  };
  const table = await leagueTable("football/nfl", null, async () => Response.json(feed));
  assert.deepEqual(table.columns, ["PCT", "GB", "STRK"]);
  assert.deepEqual(
    table.rows.map((r) => [r.rank, r.name, ...r.cells]),
    [
      [1, "High", ".900", "-", ""],
      [2, "Low", ".200", "", "L2"]
    ]
  );
  assert.match(table.rows[0].teamKey, /^[\w-]{22}$/);
  await assert.rejects(leagueTable("guide/wwe", null), /Unsupported/);
});

test("guide cells clip programmes to the window and fill the gaps", async () => {
  const { guideCells } = await import("./epg.js");
  const a = { start: 0, end: 20 };
  const b = { start: 30, end: 90 };
  assert.deepEqual(guideCells([a, b], 10, 60), [
    { start: 10, end: 20, programme: a },
    { start: 20, end: 30, programme: null },
    { start: 30, end: 60, programme: b }
  ]);
  assert.deepEqual(guideCells([], 0, 5), [{ start: 0, end: 5, programme: null }]);
  // Overlapping listings never draw on top of each other.
  assert.deepEqual(
    guideCells([a, { start: 10, end: 40 }], 0, 40).map((c) => [c.start, c.end]),
    [
      [0, 20],
      [20, 40]
    ]
  );
});

test("the guide window is twelve hours, holds the wanted time and stays in bounds", async () => {
  const { guideBounds, guideDays, windowAround, dayStart, HOUR, DAY, MAX_WINDOW } =
    await import("./epg.js");
  const now = new Date(2026, 11, 28, 12, 10).getTime();
  const bounds = guideBounds(now, 30);
  assert.ok(now - bounds.min >= 7 * DAY && now - bounds.min < 7 * DAY + HOUR);
  assert.ok(now - guideBounds(now).min < DAY + HOUR);
  for (const time of [bounds.min, now, bounds.max - HOUR]) {
    const win = windowAround(time, bounds);
    assert.equal(win.to - win.from, MAX_WINDOW);
    assert.ok(win.from >= bounds.min && win.to <= bounds.max);
    assert.ok(time >= win.from && time < win.to);
  }
  const days = guideDays(guideBounds(now));
  assert.deepEqual(
    days,
    [-1, 0, 1, 2, 3].map((n) => dayStart(now, n))
  );
});

test("provider marks come off titles once", async () => {
  const { titleMarks } = await import("./epg.js");
  assert.deepEqual(titleMarks({ title: "Morning in America ᴸᶦᵛᵉ (New)" }), {
    title: "Morning in America",
    live: true,
    isNew: true
  });
  assert.deepEqual(titleMarks({ title: "Live: Final" }), {
    title: "Final",
    live: true,
    isNew: false
  });
  for (const title of ["Live at Five", "New Girl", "Alive"])
    assert.deepEqual(titleMarks({ title }), { title, live: false, isNew: false });
});
