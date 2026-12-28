// The catalog rows Home shows before the network has answered.
//
// Continue Watching has always painted from a local copy; the catalog rows
// waited for every launch's first requests. This keeps a small copy of the rows
// nearest the top, one per profile, so Home opens on them and the fresh rows
// replace them in place.

import { LocalStore } from "../../../core/storage/localStore.js";
import { isMediaCatalogBase } from "../../../data/repository/mediaServerCatalogRepository.js";

export const HOME_ROWS_SNAPSHOT_KEY = "homeRowsSnapshot";
export const HOME_ROWS_SNAPSHOT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_ROWS = 8;
const MAX_ITEMS = 15;
const MAX_PROFILES = 4;
// localStorage is shared with watch history and settings, which matter more.
export const HOME_ROWS_SNAPSHOT_MAX_CHARS = 250_000;
// Only the first items of a row can become the featured title, which is the
// only place on Home that shows a synopsis.
const ITEMS_WITH_DESCRIPTION = 4;

function snapshotRow(row, now) {
  const { result, loadingItems, fromSnapshot, refreshPending, ...rest } = row;
  const { items, ...data } = result.data;
  return {
    ...rest,
    // A row that could not be refreshed keeps its age, or it would never expire.
    savedAt: fromSnapshot ? Number(row.savedAt || 0) : now,
    result: {
      status: "success",
      data: {
        ...data,
        items: items
          .slice(0, MAX_ITEMS)
          .map((item, index) =>
            index < ITEMS_WITH_DESCRIPTION ? item : { ...item, description: "" }
          )
      }
    }
  };
}

export function buildHomeRowsSnapshot(rows = [], now = Date.now()) {
  return rows
    .filter(
      (row) =>
        row?.rowKind !== "collection" &&
        row?.result?.status === "success" &&
        row.result.data?.items?.length &&
        // A media server's artwork addresses carry its access token.
        !isMediaCatalogBase(row.addonBaseUrl)
    )
    .slice(0, MAX_ROWS)
    .map((row) => snapshotRow(row, now));
}

export function readHomeRowsSnapshot(profileId, now = Date.now()) {
  const entry = LocalStore.get(HOME_ROWS_SNAPSHOT_KEY, {})?.[String(profileId || "")];
  if (!Array.isArray(entry?.rows)) return [];
  return entry.rows
    .filter((row) => {
      const age = now - Number(row?.savedAt || 0);
      return (
        age >= 0 &&
        age <= HOME_ROWS_SNAPSHOT_MAX_AGE_MS &&
        row?.homeCatalogKey &&
        Array.isArray(row.result?.data?.items)
      );
    })
    .map((row) => ({ ...row, fromSnapshot: true }));
}

export function writeHomeRowsSnapshot(profileId, rows, now = Date.now()) {
  const key = String(profileId || "");
  if (!key) return false;
  const snapshot = buildHomeRowsSnapshot(rows, now);
  while (snapshot.length && JSON.stringify(snapshot).length > HOME_ROWS_SNAPSHOT_MAX_CHARS) {
    snapshot.pop();
  }
  const store = LocalStore.get(HOME_ROWS_SNAPSHOT_KEY, {});
  if (!snapshot.length) {
    // Rows still loading say nothing yet; none at all means there is nothing to open on.
    if (store?.[key] && !rows.some((row) => row?.result?.status === "loading")) {
      delete store[key];
      LocalStore.set(HOME_ROWS_SNAPSHOT_KEY, store);
    }
    return false;
  }
  const entries = Object.entries({ ...store, [key]: { savedAt: now, rows: snapshot } })
    .sort(([, left], [, right]) => Number(right?.savedAt || 0) - Number(left?.savedAt || 0))
    .slice(0, MAX_PROFILES);
  if (LocalStore.set(HOME_ROWS_SNAPSHOT_KEY, Object.fromEntries(entries))) return true;
  // Storage is full. This copy is the one thing here that can be fetched again.
  LocalStore.remove(HOME_ROWS_SNAPSHOT_KEY);
  return false;
}

/**
 * Put freshly fetched rows over the ones on screen.
 *
 * A saved row stays while its catalog is slow or unreachable, marked so the
 * retry pass still asks for it.
 */
export function mergeHomeRows(current = [], incoming = []) {
  const merged = new Map(current.map((row) => [row.homeCatalogKey, row]));
  incoming.forEach((row) => {
    const existing = merged.get(row.homeCatalogKey);
    merged.set(
      row.homeCatalogKey,
      existing?.fromSnapshot && row.result?.status !== "success"
        ? { ...existing, refreshPending: true }
        : row
    );
  });
  return Array.from(merged.values());
}

/**
 * Saved rows still waiting for their fresh copy.
 *
 * `catalogBaseUrls` maps each catalog that exists now to its add-on's address:
 * a row saved from another address belongs to a configuration that is gone.
 */
export function remainingSnapshotRows(rows = [], catalogBaseUrls = new Map()) {
  return rows.filter(
    (row) => row?.fromSnapshot && catalogBaseUrls.get(row.homeCatalogKey) === row.addonBaseUrl
  );
}
