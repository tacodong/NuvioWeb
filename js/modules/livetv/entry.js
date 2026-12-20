// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
export const liveTvEnabled = String(globalThis.__NUVIO_ENV__?.NUVIO_LIVETV_ENABLED) === "true";

const icon =
  '<path fill="none" stroke="currentColor" stroke-width="2" d="M2 4h20v14H2zM7 21h10M10 8l5 3-5 3z"/>';
export const liveTvItem = {
  route: "liveTv",
  action: "gotoLiveTv",
  labelKey: "sidebar.liveTv",
  label: "Live TV",
  fallback: "Live TV",
  icon,
  iconType: "svg",
  iconMarkup: icon
};

// Material "EmojiEvents" trophy (Apache-2.0), the icon Nuvio+IPTV uses for Sports.
const sportsIcon =
  '<path fill="currentColor" d="M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94.63 1.5 1.98 2.63 3.61 2.96V19H7v2h10v-2h-4v-3.1c1.63-.33 2.98-1.46 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z"/>';
export const sportsItem = {
  route: "sports",
  action: "gotoSports",
  labelKey: "sidebar.sports",
  label: "Sports",
  fallback: "Sports",
  icon: sportsIcon,
  iconType: "svg",
  iconMarkup: sportsIcon
};
