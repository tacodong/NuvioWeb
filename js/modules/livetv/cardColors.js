// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
// The colours of the game cards, adapted from Nuvio+IPTV's MuiCardMath.kt (GPL-3.0). Worked in OKLCH, so a
// darker or more vivid team colour keeps its hue; computed here because older TV browsers have no oklch().

const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const gamma = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const apart = (a, b) => {
  const d = Math.abs(a - b) % 360;
  return Math.min(d, 360 - d);
};

function toLch(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => linear(parseInt(hex.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const x = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const y = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return {
    l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    c: Math.hypot(x, y),
    h: ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360
  };
}

/** A colour a screen can't show keeps its lightness and hue and loses chroma. */
function toHex(l, c, h) {
  const L = clamp(l, 0, 1);
  const angle = (h * Math.PI) / 180;
  const at = (chroma) => {
    const a = chroma * Math.cos(angle);
    const b = chroma * Math.sin(angle);
    const x = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const y = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const z = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [
      4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z,
      -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z,
      -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z
    ];
  };
  const fits = (rgb) => rgb.every((v) => v >= -0.0005 && v <= 1.0005);
  let rgb = at(c);
  if (!fits(rgb)) {
    let lo = 0;
    let hi = c;
    for (let i = 0; i < 13; i++) {
      const mid = (lo + hi) / 2;
      if (fits(at(mid))) lo = mid;
      else hi = mid;
    }
    rgb = at(lo);
  }
  return `#${rgb
    .map((v) =>
      Math.round(gamma(clamp(v, 0, 1)) * 255)
        .toString(16)
        .padStart(2, "0")
    )
    .join("")}`;
}

/** One team colour made vivid inside a design's lightness range; a grey becomes a calm blue-grey. */
function prepared(hex, { vivid, low, high }) {
  const x = toLch(hex);
  if (x.c < 0.032) return { l: clamp(0.3 + 0.34 * x.l, 0.32, 0.54), c: 0.014, h: 262 };
  // Yellow turns to khaki when it is darkened.
  const yellow = Math.max(0, 1 - apart(x.h, 98) / 56);
  const lo = low + 0.08 * yellow;
  const hi = high + 0.13 * yellow;
  return {
    l: lo + ((clamp(x.l, 0.18, 0.86) - 0.18) / 0.68) * (hi - lo),
    c: clamp(Math.max(x.c, 0.12) * vivid, 0.096, 0.25),
    h: (x.h - 10 * yellow + 360) % 360
  };
}

/** Both sides; two colours of the same family are pulled apart in lightness. */
function pair(a, b, look) {
  const x = prepared(a, look);
  const y = prepared(b, look);
  if (x.c > 0.04 && y.c > 0.04 && apart(x.h, y.h) < 26) {
    const [light, dark] = x.l >= y.l ? [x, y] : [y, x];
    light.l += 0.05;
    dark.l -= 0.06;
  }
  return [x, y];
}

const kept = new Map();
function remember(key, make) {
  if (!kept.has(key)) {
    if (kept.size > 300) kept.clear();
    kept.set(key, make());
  }
  return kept.get(key);
}

/** Split: each half runs from light at the cut to dark in its far corner. */
export const splitColors = (a, b) =>
  remember(`split${a}${b}`, () =>
    pair(a, b, { vivid: 1.2, low: 0.42, high: 0.63 }).map(({ l, c, h }) => [
      toHex(clamp(l + 0.1575, 0.36, 0.84), c * 1.05, h),
      toHex(l, c, h),
      toHex(clamp(l - 0.231, 0.16, 0.68), c * 0.94, h)
    ])
  );

/** Gradient, Stacked and Tiles: each team's colour and the darker one it runs into. */
export const calmColors = (a, b) =>
  remember(`calm${a}${b}`, () =>
    pair(a, b, { vivid: 1.05, low: 0.42, high: 0.58 }).map(({ l, c, h }) => [
      toHex(l, c, h),
      toHex(Math.max(0.16, l - 0.14), c * 0.85, h)
    ])
  );
