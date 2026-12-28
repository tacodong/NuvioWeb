import assert from "node:assert/strict";
import test, { beforeEach } from "node:test";

const values = new Map();
let quota = Infinity;
globalThis.localStorage = {
  getItem: (key) => values.get(key) ?? null,
  setItem: (key, value) => {
    if (value.length > quota) throw new Error("QuotaExceededError");
    values.set(key, value);
  },
  removeItem: (key) => values.delete(key),
  key: (index) => [...values.keys()][index] ?? null,
  get length() {
    return values.size;
  }
};
const {
  buildHomeRowsSnapshot,
  HOME_ROWS_SNAPSHOT_KEY,
  HOME_ROWS_SNAPSHOT_MAX_AGE_MS,
  HOME_ROWS_SNAPSHOT_MAX_CHARS,
  mergeHomeRows,
  readHomeRowsSnapshot,
  remainingSnapshotRows,
  writeHomeRowsSnapshot
} = await import("./homeRowsSnapshot.js");
const { clearAccountLocalData, clearProfileLocalData } =
  await import("../../../core/auth/accountLocalDataReset.js");

const row = (key, { items = 20, status = "success", ...rest } = {}) => ({
  homeCatalogKey: key,
  addonBaseUrl: "https://addon.example",
  ...rest,
  result:
    status === "success"
      ? {
          status,
          data: {
            items: Array.from({ length: items }, (_, index) => ({
              id: `${key}-${index}`,
              name: "Title",
              description: "Synopsis"
            }))
          }
        }
      : { status }
});

beforeEach(() => {
  values.clear();
  quota = Infinity;
});

test("a profile gets its own saved rows back, marked as saved", () => {
  assert.equal(writeHomeRowsSnapshot("1", [row("a")], 1000), true);
  const [saved] = readHomeRowsSnapshot("1", 2000);
  assert.equal(saved.homeCatalogKey, "a");
  assert.equal(saved.fromSnapshot, true);
  assert.equal(saved.result.data.items.length, 15);
  assert.equal(saved.result.data.items[0].description, "Synopsis");
  assert.equal(saved.result.data.items[14].description, "");
  assert.deepEqual(readHomeRowsSnapshot("2", 2000), []);
});

test("rows that cannot or must not be kept are left out", () => {
  const snapshot = buildHomeRowsSnapshot([
    row("loading", { status: "loading" }),
    row("empty", { items: 0 }),
    row("collection", { rowKind: "collection" }),
    ...Array.from({ length: 12 }, (_, index) => row(`r${index}`))
  ]);
  assert.deepEqual(
    snapshot.map((entry) => entry.homeCatalogKey),
    ["r0", "r1", "r2", "r3", "r4", "r5", "r6", "r7"]
  );
});

test("media server rows are never saved", () => {
  assert.deepEqual(
    buildHomeRowsSnapshot([row("media", { addonBaseUrl: "nuvio-server://home" })]),
    []
  );
});

test("old, damaged and future copies are ignored", () => {
  writeHomeRowsSnapshot("1", [row("a")], 1000);
  assert.deepEqual(readHomeRowsSnapshot("1", 1001 + HOME_ROWS_SNAPSHOT_MAX_AGE_MS), []);
  assert.deepEqual(readHomeRowsSnapshot("1", 500), []);
  values.set(HOME_ROWS_SNAPSHOT_KEY, '{"1":{"savedAt":1000,"rows":[null,{}]}}');
  assert.deepEqual(readHomeRowsSnapshot("1", 1000), []);
  values.set(HOME_ROWS_SNAPSHOT_KEY, "null");
  assert.deepEqual(readHomeRowsSnapshot("1", 1000), []);
});

test("the copy stays within its size and gives way when storage is full", () => {
  const big = Array.from({ length: 8 }, (_, index) => {
    const entry = row(`r${index}`);
    entry.result.data.items.forEach((item) => {
      item.poster = "x".repeat(4000);
    });
    return entry;
  });
  writeHomeRowsSnapshot("1", big, 1000);
  const kept = readHomeRowsSnapshot("1", 1000);
  assert.ok(kept.length > 0 && kept.length < 8);
  assert.ok(values.get(HOME_ROWS_SNAPSHOT_KEY).length < HOME_ROWS_SNAPSHOT_MAX_CHARS + 200);
  quota = 10;
  assert.equal(writeHomeRowsSnapshot("1", big, 1000), false);
  assert.equal(values.has(HOME_ROWS_SNAPSHOT_KEY), false);
});

test("deleting a profile or signing out removes its saved rows", () => {
  writeHomeRowsSnapshot("1", [row("a")], 1000);
  writeHomeRowsSnapshot("2", [row("b")], 1000);
  clearProfileLocalData("1");
  assert.deepEqual(readHomeRowsSnapshot("1", 1000), []);
  assert.equal(readHomeRowsSnapshot("2", 1000).length, 1);
  clearAccountLocalData(globalThis.localStorage, null);
  assert.equal(values.has(HOME_ROWS_SNAPSHOT_KEY), false);
});

test("a fresh row replaces its saved one, and a slow one leaves it standing", () => {
  const saved = [row("a", { fromSnapshot: true }), row("b", { fromSnapshot: true })];
  const merged = mergeHomeRows(saved, [
    row("a", { items: 3 }),
    row("b", { status: "loading" }),
    row("c", { status: "loading" })
  ]);
  assert.deepEqual(
    merged.map((entry) => [
      entry.homeCatalogKey,
      entry.result.status,
      Boolean(entry.fromSnapshot),
      Boolean(entry.refreshPending)
    ]),
    [
      ["a", "success", false, false],
      ["b", "success", true, true],
      ["c", "loading", false, false]
    ]
  );
});

test("a row that keeps failing to refresh still expires", () => {
  const day = 24 * 60 * 60 * 1000;
  writeHomeRowsSnapshot("1", [row("a")], 1000);
  for (let visit = 1; visit <= 6; visit += 1) {
    const saved = readHomeRowsSnapshot("1", 1000 + visit * day);
    assert.equal(saved[0].homeCatalogKey, "a");
    writeHomeRowsSnapshot("1", [saved[0], row("fresh")], 1000 + visit * day);
  }
  assert.deepEqual(
    readHomeRowsSnapshot("1", 1001 + 7 * day).map((entry) => entry.homeCatalogKey),
    ["fresh"]
  );
});

test("a profile left with no rows opens on none, but not while they are loading", () => {
  writeHomeRowsSnapshot("1", [row("a")], 1000);
  writeHomeRowsSnapshot("1", [row("a", { status: "loading" })], 1000);
  assert.equal(readHomeRowsSnapshot("1", 1000).length, 1);
  writeHomeRowsSnapshot("1", [row("a", { items: 0 })], 1000);
  assert.deepEqual(readHomeRowsSnapshot("1", 1000), []);
});

test("a saved row whose catalog was removed or moved goes with the first load", () => {
  const rows = [row("a", { fromSnapshot: true }), row("gone", { fromSnapshot: true }), row("c")];
  rows.push(row("moved", { fromSnapshot: true }));
  const base = "https://addon.example";
  assert.deepEqual(
    remainingSnapshotRows(
      rows,
      new Map([
        ["a", base],
        ["c", base],
        ["moved", `${base}/new`]
      ])
    ).map((entry) => entry.homeCatalogKey),
    ["a"]
  );
});
