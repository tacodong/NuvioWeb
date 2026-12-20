// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
// Pure guide maths: time windows, now/next, block placement and the local "recently watched" list.
export const MINUTE = 60000;
export const SLOT = 30 * MINUTE;
export const HOUR = 60 * MINUTE;
export const MAX_WINDOW = 12 * HOUR;
export const MAX_GUIDE_IDS = 200;

export function toMs(value) {
  if (typeof value === "number") return value;
  const n = Number(value);
  return Number.isFinite(n) && String(value).trim() !== "" ? n : Date.parse(value);
}

export const slotStart = (ms) => Math.floor(ms / SLOT) * SLOT;

/** A guide request window aligned to half hours, starting `back` slots before now, never over 12 h. */
export function guideWindow(now, { back = 0, hours = 4, shift = 0 } = {}) {
  const from = slotStart(now) - back * SLOT + shift * HOUR;
  return { from, to: from + Math.min(hours * HOUR, MAX_WINDOW) };
}

export function slots({ from, to }) {
  const list = [];
  for (let t = from; t < to; t += SLOT) list.push(t);
  return list;
}

/** Sorts each channel's programmes and drops rows without a usable time range. */
export function normalizeGuide(raw) {
  const out = {};
  for (const [id, rows] of Object.entries(raw || {})) {
    if (!Array.isArray(rows)) continue;
    out[id] = rows
      .map((p) => ({ ...p, start: toMs(p.start), end: toMs(p.end ?? p.stop) }))
      .filter((p) => Number.isFinite(p.start) && p.end > p.start)
      .sort((a, b) => a.start - b.start);
  }
  return out;
}

export function nowNext(programmes = [], now = Date.now()) {
  const index = programmes.findIndex((p) => p.start <= now && now < p.end);
  if (index >= 0) return { now: programmes[index], next: programmes[index + 1] || null };
  return { now: null, next: programmes.find((p) => p.start > now) || null };
}

export function progress(p, now = Date.now()) {
  if (!p || p.end <= p.start) return 0;
  return Math.min(1, Math.max(0, (now - p.start) / (p.end - p.start)));
}

export const minutesLeft = (p, now = Date.now()) => Math.max(0, Math.ceil((p.end - now) / MINUTE));

/** Pixel offset and width of a programme inside a window; null when it falls outside. */
export function place(p, { from, to }, pxPerHour) {
  const start = Math.max(p.start, from);
  const end = Math.min(p.end, to);
  if (end <= start) return null;
  const k = pxPerHour / HOUR;
  return { left: (start - from) * k, width: (end - start) * k, clipped: p.start < from };
}

export function chunks(list, size = MAX_GUIDE_IDS) {
  const out = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

export function clock(ms) {
  return new Date(ms).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

const recentKey = (profile) => `livetv:recent:${profile ?? "default"}`;
const keep = ({ id, name, number, logo, groupId }) => ({ id, name, number, logo, groupId });

export function readRecent(storage, profile) {
  try {
    const rows = JSON.parse(storage.getItem(recentKey(profile)) || "[]");
    return Array.isArray(rows) ? rows.filter((r) => r && typeof r.id === "string") : [];
  } catch {
    return [];
  }
}

/** Moves the channel to the front, de-duplicated and capped. Storage errors leave the list in memory. */
export function pushRecent(storage, profile, channel, max = 20) {
  const rows = [keep(channel), ...readRecent(storage, profile).filter((r) => r.id !== channel.id)];
  const list = rows.slice(0, max);
  try {
    storage.setItem(recentKey(profile), JSON.stringify(list));
  } catch {
    // Private mode or full storage: the list simply is not kept.
  }
  return list;
}

/** Favourites may arrive as IDs or channel objects. */
export function favoriteIds(rows) {
  return new Set(
    (Array.isArray(rows) ? rows : [])
      .map((r) => (typeof r === "string" ? r : r?.channelId || r?.id))
      .filter((id) => typeof id === "string")
  );
}
