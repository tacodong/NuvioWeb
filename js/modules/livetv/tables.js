// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import { leagues } from "./leagues.js";
import { leagueTable } from "./sports.js";
import { Crest } from "./artwork.js";
import { Icon } from "./icons.js";

export const hasTable = (id) =>
  /^(football|basketball|soccer|rugby|rugby-league|australian-football)\/|^hockey\/(nhl|pwhl)|^baseball\/mlb/.test(
    id || ""
  );

const kept = new Map();
async function keptTable(id, signal) {
  const old = kept.get(id);
  if (old && Date.now() - old.at < 300000) return old.table;
  const table = await leagueTable(id, signal);
  kept.set(id, { at: Date.now(), table });
  return table;
}

/** `{ table, failed }` for a league, both empty while it loads. A league without standings has no groups. */
export function useTable(leagueId) {
  const [state, setState] = useState({});
  useEffect(() => {
    if (!hasTable(leagueId)) return;
    const controller = new AbortController();
    const done = (value) => !controller.signal.aborted && setState({ leagueId, ...value });
    keptTable(leagueId, controller.signal).then(
      (table) => done({ table }),
      () => done({ failed: true })
    );
    return () => controller.abort();
  }, [leagueId]);
  return state.leagueId === leagueId ? state : {};
}

const inGame = (game, row) => (game?.teams || []).some((t) => t.teamKey === row.teamKey);
export const isFollowed = (follows, teamKey) => follows.some((f) => f.teamKey === teamKey);

/** Five rows of the league's table around the teams of a game. */
export function SpotTable({ table, game, follows }) {
  const group = table.groups.find((g) => g.rows.some((r) => inGame(game, r))) || table.groups[0];
  const first = group.rows.findIndex((r) => inGame(game, r));
  const from = Math.max(0, Math.min(first - 1, group.rows.length - 5));
  const main = table.columns.indexOf(table.main);
  const name = table.groups.length > 1 ? group.name : leagues[game.leagueId];
  return h(
    "section",
    { class: "lsp-spottable" },
    h("h3", { class: "lsp-over" }, `${name} table`),
    group.rows.slice(from, from + 5).map((r) => {
      const mine = inGame(game, r) || isFollowed(follows, r.teamKey);
      return h(
        "p",
        { key: r.teamKey, class: mine ? "is-mine" : "" },
        h("span", null, r.rank),
        h("b", null, r.short),
        h("strong", null, r.cells[main])
      );
    })
  );
}

const MAJOR = new Set(["GP", "GD", "PTS", "W", "L", "PCT"]);

/** Every group of a table; with a game, only its teams' part until Full table is chosen. */
export function FullTable({ leagueId, follows, game }) {
  const { table, failed } = useTable(leagueId);
  const [full, setFull] = useState(!game);
  if (!table?.rows.length)
    return h(
      "p",
      { class: "lsp-note", role: "status" },
      failed
        ? "Couldn’t get this table right now."
        : table || !hasTable(leagueId)
          ? `No table for ${leagues[leagueId]}.`
          : `Getting the ${leagues[leagueId]} table…`
    );
  const cells = table.columns.map((c, i) => ({
    c,
    i,
    // A phone has room for three.
    minor: !MAJOR.has(c) || (table.main === "PTS" && /^[WL]$/.test(c))
  }));
  const groups = game
    ? table.groups.filter((g) => g.rows.some((r) => inGame(game, r)))
    : table.groups;
  return h(
    "div",
    { class: "lsp-table" },
    (groups.length ? groups : table.groups).map((g) => {
      const places = g.rows.flatMap((r, i) => (inGame(game, r) ? [i] : []));
      const from = full || !places.length ? 0 : Math.max(0, places[0] - 2);
      const to =
        full || !places.length ? g.rows.length : Math.max(places[places.length - 1] + 3, from + 7);
      return h(
        "table",
        { key: g.name },
        table.groups.length > 1 && h("caption", null, g.name),
        h(
          "thead",
          null,
          h(
            "tr",
            null,
            h("th", { scope: "col" }, "#"),
            h("th", { scope: "col" }, "Team"),
            cells.map(({ c, minor }) =>
              h("th", { key: c, scope: "col", class: minor ? "is-minor" : "" }, c)
            )
          )
        ),
        h(
          "tbody",
          null,
          g.rows.slice(from, to).map((r) =>
            h(
              "tr",
              {
                key: r.teamKey,
                class: inGame(game, r) || isFollowed(follows, r.teamKey) ? "is-mine" : ""
              },
              h("td", { style: r.zone && { boxShadow: `inset 4px 0 ${r.zone}` } }, r.rank),
              h(
                "td",
                null,
                h(
                  "span",
                  null,
                  h(Crest, { team: r, size: 26 }),
                  h("b", null, r.name),
                  isFollowed(follows, r.teamKey) && h(Icon, { name: "star", size: 13, fill: true })
                )
              ),
              cells.map(({ c, i, minor }) =>
                h(
                  "td",
                  { key: c, class: minor ? "is-minor" : c === table.main ? "is-main" : "" },
                  r.cells[i] || "–"
                )
              )
            )
          )
        )
      );
    }),
    game &&
      !full &&
      h("button", { type: "button", class: "lsp-pill", onClick: () => setFull(true) }, "Full table")
  );
}
