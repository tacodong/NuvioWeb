// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
import { h } from "preact";
import { useState } from "preact/hooks";
import { artwork } from "./sports.js";

// Nuvio+IPTV's own colours for the best-known leagues; the rest get a steady one from their name.
const leagueColors = Object.fromEntries(
  (
    "football/nfl 013369 football/college-football 1e3a5f football/cfl c8102e basketball/nba 1d428a " +
    "basketball/wnba c8102e basketball/mens-college-basketball 2b4c7e basketball/womens-college-basketball 5b3a8c " +
    "hockey/nhl 111111 baseball/mlb 002d72 soccer/eng.1 3d195b soccer/eng.2 1c2c5b soccer/eng.fa 7a0019 " +
    "soccer/eng.league_cup 00563f soccer/uefa.champions 0b1e5b soccer/uefa.europa f26522 " +
    "soccer/uefa.europa.conf 00a859 soccer/esp.1 ee3524 soccer/ita.1 024494 soccer/ger.1 d20515 " +
    "soccer/fra.1 091c3e soccer/usa.1 001f5b soccer/usa.nwsl 0a2240 soccer/mex.1 1a7f3c soccer/fifa.world 56042c " +
    "mma/ufc d20a0a racing/f1 e10600 racing/nascar-premier 007ac2 golf/pga 003865 tennis/atp 003a70 " +
    "tennis/wta 6a1b9a rugby/180659 0a2463 rugby-league/3 1e2a5e australian-football/afl 01285e cricket/panel 0e5a3a"
  )
    .match(/\S+ \S+/g)
    .map((pair) => pair.split(" "))
);
export function leagueColor(id = "", name = "") {
  if (leagueColors[id]) return `#${leagueColors[id]}`;
  let hue = 0;
  for (const c of id || name || "") hue = (hue * 31 + c.charCodeAt(0)) % 360;
  const part = (n) => {
    const k = (n + hue / 30) % 12;
    const v = 0.32 - 0.144 * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(v * 255)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${part(0)}${part(8)}${part(4)}`;
}

const letters = (value) =>
  String(value || "?")
    .replace(/[^\p{L}\p{N}]/gu, "")
    .slice(0, 3)
    .toUpperCase();

// Sizes are pixels, or the design's own unit ("50u") that follows the size of the cards.
const length = (size) =>
  typeof size === "number" ? `${size}px` : `calc(var(--f) * ${parseFloat(size)})`;

/** A round badge: the feed's artwork, or short letters on the given colour without it. */
function Badge({ kind, art, label, color, size }) {
  const src = artwork.get(art);
  const [failed, setFailed] = useState("");
  const image = src && failed !== src;
  return h(
    "span",
    {
      class: `${kind}${image ? " has-art" : ""}`,
      style: {
        background: image ? undefined : color,
        width: length(size),
        height: length(size),
        fontSize: `calc(${length(size)} * .32)`
      }
    },
    image
      ? h("img", {
          src,
          alt: "",
          loading: "lazy",
          decoding: "async",
          referrerPolicy: "no-referrer",
          onError: () => setFailed(src)
        })
      : letters(label)
  );
}
export const Mark = ({ id, name, size = 16 }) =>
  h(Badge, { kind: "lsp-mark", art: id, label: name, color: leagueColor(id, name), size });
export const Crest = ({ team, size = 18 }) =>
  h(Badge, {
    kind: "lsp-crest",
    art: team.teamKey,
    label: team.abbr || team.short || team.name,
    color: team.color || "#496884",
    size
  });
