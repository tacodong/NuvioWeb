// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
export function playbackUrl(path, origin) {
  if (typeof path !== "string" || !/^\/api\/livetv\/play\/[\w-]{22}\/index\.m3u8$/.test(path)) {
    throw new Error("Invalid Live TV playlist");
  }
  return new URL(path, origin).href;
}

const MESSAGES = {
  playlist_invalid: "That playlist wasn’t accepted. Check the address and try again.",
  playlist_limit: "You’ve reached the playlist limit. Remove one to add another.",
  too_many_changes: "Too many changes. Wait a while, then try again.",
  guest_streams_busy: "Too many people are watching right now. Try again later."
};

export function createClient(
  getToken,
  signal,
  { request = fetch, origin = location.origin, profile, reload = () => location.reload() } = {}
) {
  async function api(path, body, method = body ? "POST" : "GET", read = "json") {
    const token = await getToken();
    if (!token) throw new Error("Sign in to watch Live TV.");
    const response = await request(`/api/livetv/${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(/^(sports|favorites|sources|groups|channels)\b/.test(path) && {
          "X-Nuvio-Profile": String(profile)
        }),
        ...(body && { "Content-Type": "application/json" })
      },
      body: body && JSON.stringify(body),
      credentials: "same-origin",
      mode: "same-origin",
      redirect: "error",
      cache: read === "blob" ? "default" : "no-store",
      signal
    });
    if (!response.ok) {
      const code = await response.json().then(
        (data) => data?.error,
        () => ""
      );
      // The host asks for its access code on the page itself, so load that page.
      if (code === "site_access_required") reload();
      if (Object.hasOwn(MESSAGES, code || "")) throw new Error(MESSAGES[code]);
      if (response.status === 403) throw new Error("Live TV is not enabled for this account.");
      if (response.status === 401) throw new Error("Sign in to watch Live TV.");
      if (response.status === 409)
        throw Object.assign(new Error("The lineup changed. Refresh and try again."), {
          status: 409
        });
      throw new Error("Live TV is unavailable. Try again.");
    }
    if (read === "blob") return response.blob();
    return response.status === 204 ? null : response.json();
  }
  return {
    sources: () => api("sources"),
    /** Changes whenever the account's synced playlists or their settings do. */
    revision: () => api("sources?snapshot=1").then((data) => data?.syncRevision ?? ""),
    playlists: () => api("playlists"),
    addPlaylist: (playlist) => api("playlists", playlist),
    removePlaylist: (id) => api(`playlists/${encodeURIComponent(id)}`, undefined, "DELETE"),
    groups: () => api("groups"),
    channels: (groupId, q) => api(`channels?${new URLSearchParams(q ? { q } : { groupId })}`),
    /** Hosts that don't know `number` answer the search, which holds the same channel. */
    channelsNumbered: (number) =>
      api(`channels?${new URLSearchParams({ q: String(number), number: String(number) })}`),
    guide(channelIds, from, to) {
      if (!channelIds.length || channelIds.length > 200 || to - from > 12 * 3600000 || to <= from)
        throw new Error("Invalid guide window");
      return api(`guide?${new URLSearchParams({ channelIds: channelIds.join(","), from, to })}`);
    },
    favorites: () => api("channels?favorites=1"),
    /** Logos sit behind the bearer API, so an <img> cannot load them directly. */
    logo(path) {
      const m = /^\/api\/livetv\/(logo\/[\w-]{22})$/.exec(path || "");
      if (!m) throw new Error("Invalid logo");
      return api(m[1], undefined, "GET", "blob");
    },
    favorite: (channelId, enabled) =>
      api(`favorites/${encodeURIComponent(channelId)}`, undefined, enabled ? "PUT" : "DELETE"),
    context: (range) => api(`sports/context?${new URLSearchParams(range)}`),
    match: (payload) => api("sports/match", payload),
    follow: (id, enabled, team) => {
      if (!/^[\w-]{22}$/.test(id)) throw new Error("Invalid follow ID");
      return api(`sports/follows/${id}`, enabled ? team : undefined, enabled ? "PUT" : "DELETE");
    },
    async playback(channelId, programmeId) {
      const { url } = await api(
        "playback",
        programmeId ? { channelId, programmeId, mode: "catchup" } : { channelId, mode: "live" }
      );
      return playbackUrl(url, origin);
    }
  };
}
