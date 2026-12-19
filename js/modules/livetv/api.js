export function playbackUrl(path, origin) {
  if (typeof path !== "string" || !/^\/api\/livetv\/play\/[\w-]{22}\/index\.m3u8$/.test(path)) {
    throw new Error("Invalid Live TV playlist");
  }
  return new URL(path, origin).href;
}

export function createClient(getToken, signal, { request = fetch, origin = location.origin } = {}) {
  async function api(path, body) {
    const token = await getToken();
    if (!token) throw new Error("Sign in to watch Live TV.");
    const response = await request(`/api/livetv/${path}`, {
      method: body ? "POST" : "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body && { "Content-Type": "application/json" })
      },
      body: body && JSON.stringify(body),
      credentials: "same-origin",
      mode: "same-origin",
      redirect: "error",
      cache: "no-store",
      signal
    });
    if (!response.ok) {
      if (response.status === 403) throw new Error("Live TV is not enabled for this account.");
      if (response.status === 401) throw new Error("Sign in to watch Live TV.");
      throw new Error("Live TV is unavailable. Try again.");
    }
    return response.json();
  }
  return {
    sources: () => api("sources"),
    groups: () => api("groups"),
    channels: (groupId) => api(`channels?groupId=${encodeURIComponent(groupId)}`),
    async playback(channelId) {
      const { url } = await api("playback", { channelId, mode: "live" });
      return playbackUrl(url, origin);
    }
  };
}
