// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
// Pure guide maths: time windows, now/next, block placement and the local "recently watched" list.
export const MINUTE = 60000;
export const SLOT = 30 * MINUTE;
export const HOUR = 60 * MINUTE;
export const MAX_WINDOW = 12 * HOUR;
export const MAX_GUIDE_IDS = 200;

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

/** Programmes carry epoch-ms start/end; sort each channel and drop empty ranges. */
export function normalizeGuide(raw) {
  const out = {};
  for (const [id, rows] of Object.entries(raw || {})) {
    out[id] = rows.filter((p) => p.end > p.start).sort((a, b) => a.start - b.start);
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

/** A row's blocks inside a window: programmes clipped to it, and the gaps between them. */
export function guideCells(programmes = [], from, to) {
  const cells = [];
  let cursor = from;
  for (const p of programmes) {
    const start = Math.max(cursor, p.start);
    const end = Math.min(to, p.end);
    if (end <= start) continue;
    if (start > cursor) cells.push({ start: cursor, end: start, programme: null });
    cells.push({ start, end, programme: p });
    cursor = end;
  }
  if (cursor < to) cells.push({ start: cursor, end: to, programme: null });
  return cells;
}

export const DAY = 24 * HOUR;
const FUTURE_DAYS = 3;
/** How far the guide can be browsed: the archive (one to seven days) back and three days ahead. */
export function guideBounds(now, archiveDays = 0) {
  const back = Math.min(7, Math.max(1, archiveDays));
  return { min: slotStart(now - back * DAY), max: slotStart(now + FUTURE_DAYS * DAY) };
}

/** The 12-hour window to load so `time` sits three hours into it, kept inside the bounds. */
export function windowAround(time, { min, max }) {
  const from = Math.max(min, Math.min(slotStart(time) - 3 * HOUR, max - MAX_WINDOW));
  return { from, to: from + MAX_WINDOW };
}

export const dayStart = (ms, plus = 0) => {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + plus).getTime();
};

/** Local midnights from the first to the last browsable day. */
export function guideDays({ min, max }) {
  const days = [];
  for (let i = 0, t = dayStart(min); t < max; t = dayStart(min, ++i)) days.push(t);
  return days;
}

export function dayLabel(ms, now) {
  const day = dayStart(ms);
  if (day === dayStart(now)) return "Today";
  if (day === dayStart(now, -1)) return "Yesterday";
  if (day === dayStart(now, 1)) return "Tomorrow";
  return new Date(ms).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric"
  });
}

const LIVE_MARK = /\s*(?:[([]live[)\]]|\u1d38\u1da6\u1d5b\u1d49)\s*$|^live:\s+/i;
const NEW_MARK = /\s*(?:[([]new[)\]]|\u1d3a\u1d49\u02b7)\s*$|^new:\s+/i;
/** Takes a provider's LIVE and NEW marks off a title so they can be drawn as tags. */
export function titleMarks(programme) {
  let title = String(programme?.title || "").trim();
  let live = false;
  let isNew = programme?.new === true;
  for (let i = 0; i < 2; i++) {
    if (LIVE_MARK.test(title)) {
      live = true;
      title = title.replace(LIVE_MARK, "");
    }
    if (NEW_MARK.test(title)) {
      isNew = true;
      title = title.replace(NEW_MARK, "");
    }
  }
  return { title: title.trim() || String(programme?.title || ""), live, isNew };
}

export function chunks(list, size = MAX_GUIDE_IDS) {
  const out = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

export function clock(ms) {
  return new Date(ms).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

const keep = ({ id, name, number, logo, groupId }) => ({ id, name, number, logo, groupId });

function readList(storage, key) {
  try {
    const rows = JSON.parse(storage.getItem(key) || "[]");
    return Array.isArray(rows) ? rows.filter((r) => r && typeof r.id === "string") : [];
  } catch {
    return [];
  }
}
function writeList(storage, key, list) {
  try {
    storage.setItem(key, JSON.stringify(list));
  } catch {
    // Private mode or full storage: the list simply is not kept.
  }
  return list;
}
const recentKey = (profile) => `livetv:recent:${profile ?? "default"}`;
const favoriteKey = (profile) => `livetv:favorites:${profile ?? "default"}`;

export const readRecent = (storage, profile) => readList(storage, recentKey(profile));

/** Moves the channel to the front, de-duplicated and capped. */
export function pushRecent(storage, profile, channel, max = 20) {
  const rest = readRecent(storage, profile).filter((r) => r.id !== channel.id);
  return writeList(storage, recentKey(profile), [keep(channel), ...rest].slice(0, max));
}

/**
 * The server keeps favourite IDs only. Channel details for them are cached per profile so the
 * Favorites group can list channels from groups not opened yet; IDs no longer favourite drop out.
 */
export function favoriteChannels(storage, profile, ids, seen = []) {
  const known = new Map(readList(storage, favoriteKey(profile)).map((c) => [c.id, c]));
  for (const c of seen) if (ids.has(c.id)) known.set(c.id, keep(c));
  const list = [...ids].map((id) => known.get(id)).filter(Boolean);
  const changed = list.length !== known.size || seen.some((c) => ids.has(c.id));
  return changed ? writeList(storage, favoriteKey(profile), list) : list;
}
