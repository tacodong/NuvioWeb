// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
// The streams set aside for Multiview. Kept in memory only: their addresses are often private.
const FILMS = new Set(["movie", "series", "show", "anime"]);
const LIVE_WORDS =
  /\b(sports?|live|events?|channels?|iptv|nba|nfl|nhl|mlb|ufc|f1|soccer|football|racing)\b/i;

/** How many streams this device may show at once; 0 means no Multiview. */
export function paneLimit(scope = globalThis) {
  const { screen } = scope;
  // Phones have neither the room nor the memory. The screen counts, not a small window on it.
  if (!screen || Math.min(screen.width, screen.height) < 700) return 0;
  return scope.matchMedia?.("(hover:hover) and (pointer:fine)").matches ? 4 : 2;
}

export const isFilmType = (type) => FILMS.has(String(type || "").toLowerCase());
const isWeb = (url) => /^https?:\/\//i.test(url || "");

/** Only streams with an address of their own: Multiview resolves no torrents. */
export function canJoin(type, stream) {
  if (!isWeb(stream?.url)) return false;
  return !isFilmType(type) || /\.m3u8(?:$|[?#])/i.test(stream.url);
}

export function streamTile(stream, title) {
  const detail = [stream.addonName, stream.name || stream.title].filter(Boolean).join(" · ");
  return {
    id: stream.url,
    url: stream.url,
    title: title || stream.title || stream.name || "Stream",
    detail: detail.replace(/\s+/g, " ").slice(0, 120),
    headers: stream.behaviorHints?.proxyHeaders?.request || null
  };
}

export const channelTile = (channel) => ({
  id: `channel:${channel.id}`,
  channelId: channel.id,
  title: channel.name,
  detail: "Live TV"
});

/** `owner()` names the profile: one profile's streams must not turn up in another's. */
export function createTray({ owner = () => "", limit = paneLimit } = {}) {
  let tiles = [];
  let whose = owner();
  const listeners = new Set();
  function set(next) {
    tiles = next;
    for (const listener of listeners) listener(tiles);
  }
  function list() {
    if (whose !== owner()) {
      whose = owner();
      if (tiles.length) set([]);
    }
    return tiles;
  }
  return {
    list,
    /** Returns "added", "already" or "full". `instead` is the id of a stream to replace. */
    add(tile, instead) {
      const now = list();
      if (now.some((t) => t.id === tile.id)) return "already";
      // The host keeps one stream per account, so a second channel takes the first one's place.
      const target = instead || (tile.channelId && now.find((t) => t.channelId)?.id) || undefined;
      const at = now.findIndex((t) => t.id === target);
      if (at < 0 && now.length >= limit()) return "full";
      const next = at < 0 ? [...now, tile] : now.map((t, i) => (i === at ? tile : t));
      set(next.filter((t) => t === tile || !tile.channelId || !t.channelId));
      return "added";
    },
    remove: (id) => set(list().filter((t) => t.id !== id)),
    clear: () => set([]),
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    }
  };
}

const needs = (catalog) => (catalog.extra || []).filter((e) => e.isRequired);

/** Addon catalogs that look live: any type but films and shows, or a name that says so. */
export function liveCatalogs(addons) {
  return addons.flatMap((addon) =>
    (addon.catalogs || [])
      .filter(
        (c) =>
          c.apiType &&
          needs(c).every((e) => e.options?.length) &&
          (!isFilmType(c.apiType) || LIVE_WORDS.test(`${c.name} ${addon.displayName}`))
      )
      .map((c) => ({
        addonId: addon.id,
        addonName: addon.displayName,
        addonBaseUrl: addon.baseUrl,
        catalogId: c.id,
        catalogName: c.name,
        type: c.apiType,
        supportsSkip: (c.extra || []).some((e) => e.name === "skip"),
        required: needs(c).map(({ name, options }) => ({ name, options }))
      }))
  );
}
