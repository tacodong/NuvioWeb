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

const sportsIcon =
  '<path fill="none" stroke="currentColor" stroke-width="2" d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7.5l4 3-1.5 4.5h-5L8 10.5zM12 3v4.5M20.5 10l-4.5.5M17 19l-2.5-4M7 19l2.5-4M3.5 10l4.5.5"/>';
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
