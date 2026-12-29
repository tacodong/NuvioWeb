// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
import { h } from "preact";

// Simple 24px stroke glyphs drawn for this module.
const paths = {
  back: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
  down: "M6 9l6 6 6-6",
  search: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5L20 20",
  guide: "M4 6h16M4 12h16M4 18h16",
  sports:
    "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7.5l4 3-1.5 4.5h-5L8 10.5zM12 3v4.5M20.5 10l-4.5.5M17 19l-2.5-4M7 19l2.5-4M3.5 10l4.5.5",
  history: "M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4M12 8v4l3 2",
  star: "M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8L12 16.9l-5.3 2.7 1-5.8-4.2-4.1 5.9-.9z",
  tv: "M3 6h18v12H3zM8 21h8M10.5 9.5l4 2.5-4 2.5z",
  news: "M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 13h7M7 16h4",
  kids: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM9 10h.01M15 10h.01M9 14.5c1.5 1.5 4.5 1.5 6 0",
  movie: "M4 6h16v12H4zM4 10h16M8 6l-1 4M13 6l-1 4M18 6l-1 4",
  music:
    "M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z",
  explore: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z",
  home: "M4 11l8-7 8 7M6 9.5V20h12V9.5",
  list: "M4 7h11M4 12h8M4 17h5M17 10v10M14 17l3 3 3-3",
  refresh: "M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7",
  eye: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  eyeOff:
    "M3 3l18 18M10.6 6.1A9.6 9.6 0 0 1 12 6c6 0 9.5 6 9.5 6a16 16 0 0 1-2.9 3.5M6.6 6.6C3.9 8.3 2.5 12 2.5 12S6 18.5 12 18.5c1.6 0 3-.4 4.2-1.1",
  bell: "M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0",
  now: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3.5 2",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5",
  tune: "M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5",
  more: "M7.5 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM20.5 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0z",
  play: "M7 4.5v15l12-7.5z",
  pause: "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z",
  up: "M6 15l6-6 6 6",
  sound: "M4 9.5h3.5L12 6v12l-4.5-3.5H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11",
  soundOff: "M4 9.5h3.5L12 6v12l-4.5-3.5H4zM16 9.5l5 5M21 9.5l-5 5",
  captions: "M3 5h18v14H3zM10 10.5a2 2 0 1 0 0 3M17 10.5a2 2 0 1 0 0 3",
  full: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5",
  unfull: "M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5",
  moon: "M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z",
  preview: "M3 5h18v14H3zM12 12h6v4h-6z",
  replay: "M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4M10 9l5 3-5 3z",
  close: "M6 6l12 12M18 6L6 18",
  networks: "M12 12h.01M12 12v9M8.5 15.5a5 5 0 1 1 7 0M5.6 18.4a9 9 0 1 1 12.8 0",
  multiview: "M3 5h18v14H3zM12 5v14M3 12h18",
  cards: "M3 7h12v10H3zM18 9v6M21 11v2",
  check: "M5 12.5l4.5 4.5L19 7.5",
  form: "M5 20v-6M12 20V4M19 20v-9",
  info: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5.5M12 7.5h.01",
  football:
    "M4.5 19.5C3 12 7 4.5 19.5 4.5 21 12 17 19.5 4.5 19.5zM9 15l6-6M9.5 12l2.5 2.5M12 9.5l2.5 2.5",
  basketball:
    "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3v18M5.6 5.6a9 9 0 0 1 0 12.8M18.4 5.6a9 9 0 0 0 0 12.8",
  hockey: "M5 4l8 13h7M19 4l-8 13H4M10 21h4",
  baseball: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM6 5.3a9 9 0 0 1 0 13.4M18 5.3a9 9 0 0 0 0 13.4",
  soccer:
    "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7.5l4 3-1.5 4.5h-5L8 10.5zM12 3v4.5M20.5 10l-4.5.5M17 19l-2.5-4M7 19l2.5-4M3.5 10l4.5.5",
  fighting:
    "M8 15.5V8a4 4 0 0 1 4-4h3a4 4 0 0 1 4 4v4l-2 3.5V20H8zM8 12.5H6a2.3 2.3 0 0 1 0-4.5h2M8 16h9",
  racing: "M5 21V4M5 4h14v9H5M9.7 4v9M14.3 4v9M5 8.5h14",
  golf: "M11 18V3l8 4-8 4M11 16c-3.5 0-6 1-6 2.5S7.5 21 11.5 21s6.5-1 6.5-2.5c0-1.3-1.5-2.1-4-2.4",
  tennis: "M14.5 3a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM10 14L3 21M14.5 3v13M8 9.5h13",
  rugby: "M7 3v18M17 3v18M7 13h10",
  cricket: "M20 4l-5 5M15.5 6l2.5 2.5L8.5 18l-4 1.5L6 15.5zM18 16a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
  // Material "EmojiEvents" (Apache-2.0), the Sports icon in Nuvio+IPTV; drawn filled.
  trophy:
    "M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94.63 1.5 1.98 2.63 3.61 2.96V19H7v2h10v-2h-4v-3.1c1.63-.33 2.98-1.46 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z"
};
const solid = new Set(["trophy", "play", "pause", "more"]);

export function Icon({ name, size = 24, fill = false }) {
  return h(
    "svg",
    {
      class: "ltv-icon",
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      "aria-hidden": "true",
      fill: fill || solid.has(name) ? "currentColor" : "none",
      stroke: solid.has(name) ? "none" : "currentColor",
      "stroke-width": 2,
      "stroke-linecap": "round",
      "stroke-linejoin": "round"
    },
    h("path", { d: paths[name] })
  );
}

/** Desktop-style group glyph picked from the group's name. */
export function groupIcon(group) {
  if (group.id === "@recent") return "history";
  if (group.id === "@favorites") return "star";
  const t = String(group.name || "").toLowerCase();
  const has = (...words) => words.some((w) => t.includes(w));
  if (has("news")) return "news";
  if (
    /sport|football|soccer|nfl|nba|nhl|mlb|espn|golf|tennis|racing|fight|ufc|boxing|cricket|rugby|league/.test(
      t
    )
  )
    return "sports";
  if (has("kid", "child", "cartoon", "family", "junior")) return "kids";
  if (has("movie", "cinema", "film", "vod")) return "movie";
  if (has("music", "radio", "mtv")) return "music";
  if (has("doc", "nature", "science", "history", "discovery", "travel")) return "explore";
  if (has("local", "regional")) return "home";
  return "tv";
}
