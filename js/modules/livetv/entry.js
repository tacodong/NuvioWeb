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
