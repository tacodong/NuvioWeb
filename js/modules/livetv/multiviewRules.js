// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
// Multiview's rules without a page: what an address holds, and when the device has had enough.
const SNIFF = 8000;
const FORBIDDEN =
  /^(host|origin|referer|referrer|user-agent|content-length|accept-encoding|connection|cookie|range)$/i;

/** The request headers of an addon's stream that a browser lets a page send. */
export const sendable = (headers) =>
  Object.fromEntries(
    Object.entries(headers || {}).filter(([name, value]) => value && !FORBIDDEN.test(name))
  );

function byName(url) {
  const path = new URL(url).pathname.toLowerCase();
  if (path.endsWith(".m3u8")) return "hls";
  if (path.endsWith(".mpd")) return "dash";
  if (/\.(mp4|m4v|mov|webm|mkv)$/.test(path)) return "file";
  return /\.(ts|m2ts|avi|flv)$/.test(path) ? "other" : "";
}

/** "hls", "file", or "dash" and "other", which Multiview cannot play. Reads only the first bytes. */
export async function streamKind(url, { headers = {}, signal, request = fetch } = {}) {
  const named = byName(url);
  if (named) return named;
  const stop = new AbortController();
  const abort = () => stop.abort();
  signal?.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(abort, SNIFF);
  try {
    const response = await request(url, { headers, credentials: "omit", signal: stop.signal });
    const type = response.headers.get("content-type") || "";
    if (/mpegurl/i.test(type)) return "hls";
    if (/dash\+xml/i.test(type)) return "dash";
    if (/mp2t/i.test(type)) return "other";
    const moved = response.url && byName(response.url);
    if (moved) return moved;
    const { value } = await response.body.getReader().read();
    const start = new TextDecoder().decode(value?.slice(0, 64)).trimStart();
    return start.startsWith("#EXTM3U") ? "hls" : "file";
  } catch {
    // A site can refuse a page's request and still let a <video> play its file.
    return "file";
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
    stop.abort();
  }
}

const LOST = 0.15;
const ROUNDS = 3;
/**
 * Call `check` every few seconds with one `{ frames, lost, stalled }` per playing stream. It is true
 * after three bad rounds in a row: many frames dropped, or more than half the streams waiting.
 * One slow source alone does not count against the others.
 */
export function createStrain() {
  let bad = 0;
  return {
    check(streams) {
      const sum = (key) => streams.reduce((n, s) => n + Number(s[key]), 0);
      const frames = sum("frames");
      const strained =
        streams.length > 1 &&
        ((frames > 60 && sum("lost") / frames > LOST) || sum("stalled") * 2 > streams.length);
      bad = strained ? bad + 1 : 0;
      if (bad < ROUNDS) return false;
      bad = 0;
      return true;
    },
    reset() {
      bad = 0;
    }
  };
}

/** What a key does in Multiview, or null to leave it to the page. */
export function multiviewKey({ key, repeat, modified, typing, panel }) {
  if (modified) return null;
  if (key === "Escape" || key === "GoBack" || key === "BrowserBack") return "back";
  if (typing) return null;
  if (key === "Backspace") return "back";
  if (panel || repeat) return null;
  if (/^[1-4]$/.test(key)) return Number(key) - 1;
  return { m: "mute", f: "fullscreen" }[key.toLowerCase()] || null;
}
