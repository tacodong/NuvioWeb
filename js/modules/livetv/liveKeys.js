// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
// The live player's rules without a page: which key does what, and which channel comes next.
export const MAX_DIGITS = 5;
/** A typed number tunes this long after its last digit. */
export const DIGIT_WAIT = 1300;
/** Channel presses closer together than this only open the last one. */
export const ZAP_WAIT = 200;

/** The channel `step` places along, wrapping; a channel outside the list starts at its first. */
export function zapTarget(rows, id, step) {
  if (!rows?.length) return null;
  const at = rows.findIndex((c) => c.id === id);
  if (at < 0) return rows[0];
  const next = rows[(((at + step) % rows.length) + rows.length) % rows.length];
  return next.id === id ? null : next;
}

export const addDigit = (digits, digit) => (digits + digit).slice(0, MAX_DIGITS);

/** Numbers can carry leading zeros on either side: 007 finds 7. */
export function byNumber(rows, digits) {
  const wanted = Number(digits);
  return rows.find((c) => c.number != null && Number(c.number) === wanted) || null;
}

export function qualityTag(height, fps) {
  if (!height) return "";
  const name = height >= 2000 ? "4K" : height >= 1000 ? "FHD" : height >= 700 ? "HD" : "SD";
  return fps ? `${name} · ${Math.round(fps)} FPS` : name;
}

const UP = new Set(["ArrowUp", "PageUp", "ChannelUp"]);
const DOWN = new Set(["ArrowDown", "PageDown", "ChannelDown"]);

/**
 * What a key does over live video, or null to leave it to the page.
 * `typing` is a text field or list box, `button` a focused control of the bar.
 */
export function liveKey({
  key,
  repeat,
  modified,
  typing = false,
  panel = false,
  digits = "",
  button = false
}) {
  if (modified) return null;
  const back = key === "Escape" || key === "GoBack" || key === "BrowserBack";
  if (typing) return back ? "closePanel" : null;
  if (panel) return back || key === "Backspace" ? "closePanel" : null;
  if (digits) {
    if (key === "Enter") return "commitDigits";
    if (back || key === "Backspace") return "clearDigits";
  }
  if (back) return "close";
  // Channel keys keep working after a bar button was used. Holding one does not run through the list.
  if (UP.has(key)) return repeat ? "ignore" : "next";
  if (DOWN.has(key)) return repeat ? "ignore" : "previous";
  if (/^[0-9]$/.test(key)) return repeat ? "ignore" : "digit";
  if (key === "ArrowLeft") return button ? "left" : "channels";
  if (key === "ArrowRight") return button ? "right" : "banner";
  if ((key === "Enter" || key === " ") && button) return null;
  if (repeat) return null;
  if (key === "Enter") return "bar";
  if (key === " " || key === "MediaPlayPause") return "pause";
  if (key === "Backspace") return "last";
  const letter = key.length === 1 ? key.toLowerCase() : "";
  return { m: "mute", f: "fullscreen", g: "guide" }[letter] || null;
}
