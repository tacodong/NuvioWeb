// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
// The game cards: four designs after Nuvio+IPTV's MuiCardFace.kt, and the spotlight and style picker that use them.
import { h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { leagues, sportOf } from "./leagues.js";
import {
  copies,
  countdown,
  gameName,
  sameDay,
  scoresOf,
  shortChannelName,
  startTime,
  statusText
} from "./sports.js";
import { calmColors, splitColors } from "./cardColors.js";
import { Crest, leagueColor, Mark } from "./artwork.js";
import { hasTable, SpotTable, useTable } from "./tables.js";
import { useReminder } from "./reminders.js";
import { Icon } from "./icons.js";
import { IconButton } from "./parts.js";

export const STYLES = [
  ["split", "Split"],
  ["color_fade", "Gradient"],
  ["stacked", "Stacked"],
  ["tiles", "Tiles"]
];

const across = ([tone, dark]) => `linear-gradient(90deg,${tone},${dark})`;
/** Long scores get smaller letters instead of running into the crests. */
const fit = (text, size, room) => ({
  fontSize: `calc(var(--f)*${Math.min(size, Math.max(9, room / (0.6 * text.length))).toFixed(1)})`
});
const pale = (scores, i) => (scores?.loser === i ? "is-pale" : "");

/** Two team colours in the card's design; `wide` leaves the middle of the fade to the band's own words. */
function Colors({ teams, look, wide }) {
  const [a, b] = teams.map((t) => t.color);
  if (look === "color_fade") {
    const [x, y] = calmColors(a, b);
    const stops = wide
      ? `${x[0]} 0,${x[1]} 16%,transparent 36%,transparent 64%,${y[1]} 84%,${y[0]} 100%`
      : `${x[0]} 0,${x[1]} 20%,var(--m-card) 46%,var(--m-card) 54%,${y[1]} 80%,${y[0]} 100%`;
    return h("span", {
      class: "lsp-fill",
      style: { background: `linear-gradient(90deg,${stops})` }
    });
  }
  const [x, y] = splitColors(a, b);
  const half = (side, angle, [light, tone, dark]) =>
    h("span", {
      class: `lsp-half is-${side}`,
      style: { background: `linear-gradient(${angle}deg,${light},${tone} 52%,${dark})` }
    });
  return [half("left", 210, x), half("right", 150, y), h("span", { class: "lsp-cut" })];
}

function EventFace({ game, look }) {
  const color = leagueColor(game.leagueId, game.league);
  const [tone] = calmColors(color, color);
  const icon = h(Icon, { name: sportOf(game.leagueId) });
  const detail = game.note || game.venue || game.league;
  const words = [h("b", null, game.title), h("small", null, detail)];
  if (look === "stacked")
    return [
      h(
        "span",
        { class: "lsp-band is-event", style: { background: across(tone) } },
        icon,
        words[0]
      ),
      h("span", { class: "lsp-band is-event" }, words[1])
    ];
  if (look === "tiles")
    return [
      h(
        "span",
        { class: "lsp-tile", style: { background: `linear-gradient(${tone})` } },
        icon,
        h("b", null, game.league)
      ),
      h("span", { class: "lsp-tile is-words" }, words)
    ];
  return [
    h("span", { class: "lsp-slab", style: { background: across(tone) } }, icon),
    h("span", { class: "lsp-words" }, words)
  ];
}

/** The drawn part of a card, 200 by 110 of the design's units. */
export function Face({ game, look, hide }) {
  const teams = game.teams?.length === 2 && game.teams;
  const scores = scoresOf(game, hide);
  const values = scores && [scores.left, scores.right];
  let body;
  if (!teams) body = h(EventFace, { game, look });
  else if (look === "stacked" || look === "tiles") {
    const colors = calmColors(...teams.map((t) => t.color));
    body = teams.map((t, i) => {
      const value = values && h("strong", { class: pale(scores, i) }, values[i]);
      if (look === "stacked")
        return h(
          "span",
          { key: t.id, class: "lsp-band", style: { background: across(colors[i]) } },
          h(Crest, { team: t, size: "28u" }),
          h("b", { class: pale(scores, i) }, t.short || t.name),
          value
        );
      return h(
        "span",
        {
          key: t.id,
          class: `lsp-tile${values ? " is-scored" : ""}`,
          style: { background: `linear-gradient(${colors[i]})` }
        },
        h(
          "span",
          null,
          h(Crest, { team: t, size: values ? "24u" : "48u" }),
          h("b", null, t.abbr || t.short)
        ),
        values && h("strong", { class: pale(scores, i), style: fit(values[i], 38, 84) }, values[i])
      );
    });
  } else {
    const split = look !== "color_fade";
    const size = split ? (values ? "50u" : "64u") : values ? "44u" : "60u";
    body = [
      h(Colors, { key: "colors", teams, look }),
      teams.map((t, i) =>
        h("span", { key: t.id, class: `lsp-spot${i}` }, h(Crest, { team: t, size }))
      ),
      values
        ? h(
            "span",
            { key: "score", class: "lsp-score" },
            values.map((v, i) => [
              i > 0 && h("i", null, "-"),
              h(
                "strong",
                { class: pale(scores, i), style: split ? fit(v, 21, 46) : fit(v, 25, 28) },
                v
              )
            ])
          )
        : !split && h("i", { key: "vs", class: "lsp-vs" }, "vs")
    ];
  }
  return h(
    "span",
    { class: `lsp-face is-${look}${values ? " has-score" : ""}`, "aria-hidden": "true" },
    body
  );
}

/** The wide band of the spotlight, the side panel and the game page: a team at each end, words between. */
export function Band({ game, look, children, big }) {
  const teams = game.teams?.length === 2 && game.teams;
  const plates = look === "stacked" || look === "tiles";
  const colors = teams && plates && calmColors(...teams.map((t) => t.color));
  const color = leagueColor(game.leagueId, game.league);
  return h(
    "div",
    { class: `lsp-ends is-${look}${big ? " is-big" : ""}${teams ? "" : " is-solo"}` },
    teams
      ? !plates && h(Colors, { teams, look, wide: true })
      : h("span", {
          class: "lsp-slab",
          style: { background: across(calmColors(color, color)[0]) }
        }),
    teams
      ? h(
          "span",
          {
            class: "lsp-end",
            style: colors && { background: `linear-gradient(${colors[0]})` }
          },
          h(Crest, { team: teams[0], size: big ? "80u" : "72u" })
        )
      : h("span", { class: "lsp-end" }, h(Icon, { name: sportOf(game.leagueId) })),
    h("div", { class: "lsp-between" }, children),
    teams &&
      h(
        "span",
        {
          class: "lsp-end",
          style: colors && { background: `linear-gradient(${colors[1]})` }
        },
        h(Crest, { team: teams[1], size: big ? "80u" : "72u" })
      )
  );
}

export function Status({ game, now, hide }) {
  if (game.state === "live")
    return h(
      "span",
      { class: "lsp-status is-live" },
      h("b", null, "LIVE"),
      !hide && game.detail && h("span", null, game.detail)
    );
  const wait = game.start - now;
  return h(
    "span",
    { class: "lsp-status" },
    statusText(game, now, hide),
    game.state === "upcoming" &&
      wait > 0 &&
      wait < 86400000 && [" · ", h("span", { key: "wait" }, countdown(game.start, now))]
  );
}

export function BigScore({ game, hide }) {
  const scores = scoresOf(game, hide);
  if (!scores) return null;
  return h(
    "p",
    { class: "lsp-bigscore" },
    h("strong", { class: pale(scores, 0), style: fit(scores.left, 38, 80) }, scores.left),
    h("i", null, "–"),
    h("strong", { class: pale(scores, 1), style: fit(scores.right, 38, 80) }, scores.right)
  );
}

/** "On ESPN 4K · +3 more", or where the feed says it is shown. */
export function channelLine(game) {
  const found = copies(game.matches);
  if (found.length)
    return `On ${shortChannelName(found[0].name)}${found.length > 1 ? ` · +${found.length - 1} more` : ""}`;
  return (game.broadcasts || []).slice(0, 3).join(", ");
}

function Bell({ game, ...controls }) {
  const { ready, on, toggle } = useReminder({ game, ...controls });
  return h(
    "button",
    {
      type: "button",
      class: "lsp-bell",
      disabled: !ready,
      "aria-pressed": on,
      "aria-label": on ? `Remove reminder for ${game.title}` : `Remind me about ${game.title}`,
      onClick: toggle
    },
    h(Icon, { name: "bell", size: 16, fill: on })
  );
}

export function GameCard({ game, look, hide, follows, open, highlight, now, ...controls }) {
  const live = game.state === "live";
  const scores = scoresOf(game, hide);
  const found = copies(game.matches);
  const chip =
    live || game.state === "off"
      ? statusText(game, now, hide)
      : game.state === "final"
        ? "Final"
        : startTime(game);
  const name = gameName(game);
  const where = found.length ? shortChannelName(found[0].name) : game.broadcasts?.[0];
  const date =
    !sameDay(game.start, now) &&
    new Date(game.start).toLocaleDateString(undefined, {
      weekday: "short",
      day: "numeric",
      month: "short"
    });
  return h(
    "div",
    { class: "lsp-card" },
    h(
      "button",
      {
        type: "button",
        class: "lsp-cardbtn",
        id: `tv-${game.id}`,
        "aria-label": [
          name,
          scores && `${scores.left} to ${scores.right}`,
          statusText(game, now, hide),
          game.league,
          where
        ]
          .filter(Boolean)
          .join(", "),
        onMouseEnter: () => highlight?.(game),
        onFocus: () => highlight?.(game),
        onClick: () => open(game)
      },
      h(
        "span",
        { class: "lsp-frame" },
        h(Face, { game, look, hide }),
        h(
          "span",
          { class: "lsp-cardtop" },
          h(
            "span",
            { class: `lsp-chip${live ? " is-live" : ""}` },
            live && h("b", null, "LIVE"),
            (!live || !/^live$/i.test(chip)) && h("span", null, chip)
          ),
          h(Mark, { id: game.leagueId, name: game.league, size: "20u" })
        )
      ),
      h(
        "span",
        { class: "lsp-caption" },
        h("b", null, gameName(game, "short")),
        h(
          "small",
          null,
          date && h("span", null, date),
          where && h("span", { class: "lsp-where" }, where),
          found.length > 1 && h("span", null, `+${found.length - 1}`),
          !date && !where && h("span", null, game.league)
        )
      )
    ),
    game.state === "upcoming" && h(Bell, { game, ...controls })
  );
}

/** The top of My Sports: the highlighted game, with its league's table beside it. */
export function Spotlight({ game, look, hide, now, follows, open }) {
  const { table } = useTable(!hide && hasTable(game.leagueId) ? game.leagueId : "");
  const details = [
    h(BigScore, { key: "score", game, hide }),
    h(
      "p",
      { key: "status", class: "lsp-statusline" },
      h(Status, { game, now, hide }),
      h(
        "span",
        { class: "lsp-league" },
        h(Mark, { id: game.leagueId, name: game.league, size: "18u" }),
        h("span", null, game.league)
      )
    ),
    h("h2", { key: "name" }, gameName(game)),
    h("p", { key: "where", class: "lsp-soft" }, channelLine(game) || game.venue)
  ];
  const plates = game.teams?.length === 2 && (look === "stacked" || look === "tiles");
  return h(
    "div",
    { class: "lsp-spotlight" },
    h(
      "button",
      { type: "button", id: "lsp-spot", class: "lsp-spot", onClick: () => open(game, null) },
      plates
        ? h(
            "div",
            { class: "lsp-plates" },
            h(Face, { game, look, hide }),
            h("div", { class: "lsp-between" }, details.slice(1))
          )
        : h(Band, { game, look, big: true }, details)
    ),
    table?.rows.length > 0 && h(SpotTable, { table, game, follows })
  );
}

const dayStart = 1767283200000;
const sample = (id, name, abbr, color, score) => ({
  id,
  teamKey: id,
  name,
  short: name,
  abbr,
  color,
  score
});
const SAMPLE = {
  id: "sample",
  leagueId: "football/nfl",
  league: leagues["football/nfl"],
  title: "Foxes at Tridents",
  start: dayStart,
  end: dayStart + 9000000,
  state: "live",
  detail: "",
  teams: [
    sample("sample-a", "Foxes", "FOX", "#e8641c", "17"),
    sample("sample-b", "Tridents", "TRI", "#17a3ac", "20")
  ]
};

/** "Pick your game card style": every design on a made-up game. */
export function StylePicker({ look, hide, setHide, pick, close }) {
  const box = useRef(null);
  const [seen, setSeen] = useState(look);
  useEffect(() => box.current?.querySelector('[aria-pressed="true"]')?.focus(), []);
  return h(
    "div",
    { class: "lsp-veil is-center", onClick: (e) => e.target === e.currentTarget && close() },
    h(
      "section",
      {
        ref: box,
        class: "lsp-dialog",
        role: "dialog",
        "aria-modal": "true",
        "aria-labelledby": "lsp-picker"
      },
      h(
        "header",
        null,
        h("h2", { id: "lsp-picker" }, "Pick your game card style"),
        h(IconButton, { icon: "close", label: "Close", onClick: close })
      ),
      h("p", { class: "lsp-soft" }, "You can change this any time with the cards button."),
      h(
        "div",
        { class: "lsp-samples" },
        STYLES.map(([id, label]) =>
          h(
            "button",
            {
              type: "button",
              key: id,
              "aria-pressed": id === look,
              onMouseEnter: () => setSeen(id),
              onFocus: () => setSeen(id),
              onClick: () => pick(id)
            },
            h("span", { class: "lsp-frame" }, h(Face, { game: SAMPLE, look: id, hide })),
            h("b", null, label, id === look && h(Icon, { name: "check", size: 18 }))
          )
        )
      ),
      h(
        Band,
        { game: SAMPLE, look: seen },
        h(BigScore, { game: SAMPLE, hide }),
        h(Status, { game: SAMPLE, now: dayStart, hide }),
        h("b", null, SAMPLE.title)
      ),
      h(
        "button",
        {
          type: "button",
          class: "lsp-pill",
          "aria-pressed": !hide,
          onClick: () => setHide(!hide)
        },
        h(Icon, { name: hide ? "eyeOff" : "eye", size: 18 }),
        hide ? "Scores hidden" : "Scores shown"
      )
    )
  );
}
