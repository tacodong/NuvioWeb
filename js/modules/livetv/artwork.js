// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import { leagues } from "./leagues.js";
import { artwork, leagueTable } from "./sports.js";

export const hasTable = (id) =>
  /^(football\/nfl|basketball\/(nba|wnba)|hockey\/nhl|baseball\/mlb|soccer\/)/.test(id || "");
const leagueColors = {
  "football/nfl": "#013369",
  "basketball/nba": "#c9082a",
  "basketball/wnba": "#ff6f00",
  "baseball/mlb": "#041e42",
  "hockey/nhl": "#111111",
  "football/college-football": "#1f5f3a",
  "soccer/eng.1": "#3d185c",
  "soccer/usa.1": "#00245d"
};
export function leagueColor(id = "", name = "") {
  if (leagueColors[id]) return leagueColors[id];
  let n = 0;
  for (const c of id || name || "") n = (n * 31 + c.charCodeAt(0)) % 360;
  return `hsl(${n},45%,32%)`;
}

const letters = (value) =>
  String(value || "?")
    .replace(/[^\p{L}\p{N}]/gu, "")
    .slice(0, 3)
    .toUpperCase();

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
        width: `${size}px`,
        height: `${size}px`,
        fontSize: `${Math.max(6, size * 0.32)}px`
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
export const star = h("span", { class: "lsp-fstar", title: "You follow this team" }, "★");

/** With `only`, just those teams' rows (a game page); otherwise the top of the table or all of it. */
export function Table({ leagueId, follows, expanded, toggle, only }) {
  const [table, setTable] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setTable(null);
    setFailed(false);
    leagueTable(leagueId, controller.signal)
      .then(setTable)
      .catch(() => !controller.signal.aborted && setFailed(true));
    return () => controller.abort();
  }, [leagueId]);
  const mine = (r) => follows.some((f) => f.teamKey === r.teamKey);
  const rows = !table
    ? []
    : only
      ? table.rows.filter((r) => only.includes(r.teamKey))
      : expanded
        ? table.rows
        : table.rows.filter((r, i) => i < 3 || mine(r)).slice(0, 5);
  return h(
    "section",
    { class: `lsp-table${expanded ? " is-open" : ""}` },
    h(
      "header",
      { class: "lsp-shead" },
      h("h3", null, `${leagues[leagueId] || "League"} table`),
      h("span", { class: "ltv-spacer" }),
      table &&
        toggle &&
        h(
          "button",
          { type: "button", class: "lsp-link", onClick: toggle },
          expanded ? "Top teams ‹" : "Full table ›"
        )
    ),
    failed && h("p", { class: "lsp-dim" }, "Table unavailable."),
    !table && !failed && h("p", { class: "lsp-dim" }, "Loading table…"),
    table &&
      h(
        "div",
        { class: "lsp-tscroll" },
        h(
          "table",
          null,
          h(
            "thead",
            null,
            h(
              "tr",
              null,
              h("th", null, "#"),
              h("th", null, "Team"),
              h("th"),
              table.columns.map((c) => h("th", { key: c }, c))
            )
          ),
          h(
            "tbody",
            null,
            rows.map((r) =>
              h(
                "tr",
                { key: r.teamKey },
                h("td", { class: "lsp-dim" }, r.rank),
                h(
                  "td",
                  null,
                  h(
                    "span",
                    { class: "lsp-tteam" },
                    h(Crest, { team: r, size: 16 }),
                    h("b", null, r.name)
                  )
                ),
                h("td", null, mine(r) && star),
                r.cells.map((c, i) => h("td", { key: i }, c || "–"))
              )
            )
          )
        )
      )
  );
}
