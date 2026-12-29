// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
// The Sports pages besides the schedule: Tables, All leagues and Pick Your Teams.
import { h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import {
  hasScoreboard,
  isWomens,
  leagues,
  leaguesOf,
  sportOf,
  sports,
  sportsOrder,
  topSoccer
} from "./leagues.js";
import { leagueTeams } from "./sports.js";
import { Crest, Mark } from "./artwork.js";
import { FullTable, hasTable } from "./tables.js";
import { Icon } from "./icons.js";

/** A sideways list that brings its current entry into view. */
export function Rail({ class: name, current, ...props }) {
  const ref = useRef(null);
  useEffect(() => {
    const on = ref.current?.querySelector('[aria-pressed="true"],[aria-current="true"]');
    if (on) ref.current.scrollLeft = on.offsetLeft - (ref.current.clientWidth - on.offsetWidth) / 2;
  }, [current]);
  return h("div", { ref, class: `lsp-rail ${name || ""}`, ...props });
}

const leagueFollow = (follows, id) => follows.find((f) => f.kind === "league" && f.leagueId === id);

export function FollowPill({ id, follows, follow }) {
  const found = leagueFollow(follows, id);
  return h(
    "button",
    {
      type: "button",
      class: "lsp-pill",
      "aria-pressed": Boolean(found),
      onClick: () => follow({ leagueId: id, league: leagues[id] }, null, found)
    },
    h(Icon, { name: "star", size: 17, fill: Boolean(found) }),
    found ? "Following every game" : "Follow every game"
  );
}

export function TablesPage({ league, choose, followed, follows, region }) {
  const list = leaguesOf("", [league, ...followed].filter(Boolean), region).filter(hasTable);
  const id = hasTable(league) ? league : list[0];
  return [
    h(
      Rail,
      { key: "list", class: "lsp-tableleagues", current: id },
      list.map((l) =>
        h(
          "button",
          { type: "button", key: l, "aria-pressed": l === id, onClick: () => choose(l) },
          h(Mark, { id: l, name: leagues[l], size: 36 }),
          h("span", null, leagues[l])
        )
      )
    ),
    h("h2", { key: "name", class: "lsp-h2" }, leagues[id]),
    h(FullTable, { key: id, leagueId: id, follows })
  ];
}

export function LeaguesPage({ sport, followed, follows, region, open }) {
  const [everything, setEverything] = useState(false);
  const all = leaguesOf(sport, followed, region).filter(hasScoreboard);
  const top = all.filter((id) => followed.includes(id) || topSoccer.includes(id));
  const short = sport === "soccer" && !everything;
  const rest = sport === "soccer" ? all.filter((id) => !top.includes(id)) : all;
  const group = (title, ids) =>
    ids.length > 0 &&
    h(
      "section",
      { key: title },
      title && h("h3", { class: "lsp-over" }, title),
      h(
        "div",
        { class: "lsp-leagues" },
        ids.map((id) =>
          h(
            "button",
            { type: "button", key: id, onClick: () => open(id) },
            h(Mark, { id, name: leagues[id], size: 34 }),
            h("b", null, leagues[id]),
            leagueFollow(follows, id) && h(Icon, { name: "star", size: 15, fill: true })
          )
        )
      )
    );
  const women = rest.filter(isWomens);
  return [
    h("h2", { key: "sport", class: "lsp-h2" }, `${sports[sport]} leagues`),
    sport === "soccer" && group("Top leagues", top),
    !short &&
      group(
        women.length ? "Men’s and open" : "",
        rest.filter((id) => !isWomens(id))
      ),
    !short && group("Women’s", women),
    short &&
      h(
        "button",
        { type: "button", key: "all", class: "lsp-pill", onClick: () => setEverything(true) },
        "Show all competitions"
      )
  ];
}

const TEAMLESS = /^(golf|tennis|racing|fighting)$/;

function Teams({ id, follows, follow, needle }) {
  const [state, setState] = useState({});
  useEffect(() => {
    if (TEAMLESS.test(sportOf(id))) return setState({ teams: [] });
    const controller = new AbortController();
    const done = (value) => !controller.signal.aborted && setState(value);
    leagueTeams(id, controller.signal).then(
      (teams) => done({ teams }),
      () => done({ failed: true })
    );
    return () => controller.abort();
  }, []);
  const { teams, failed } = state;
  if (!teams?.length)
    return h(
      "p",
      { class: "lsp-note", role: "status" },
      failed
        ? "Couldn’t get the teams right now."
        : teams
          ? "No teams to pick here. Follow every game instead."
          : "Getting the teams…"
    );
  return h(
    "div",
    { class: "lsp-teams" },
    teams
      .filter((t) => `${t.name} ${t.abbr}`.toLowerCase().includes(needle))
      .map((t) => {
        const found = follows.find((f) => f.kind === "team" && f.teamKey === t.teamKey);
        return h(
          "button",
          {
            type: "button",
            key: t.id,
            "aria-pressed": Boolean(found),
            onClick: () => follow({ leagueId: id, league: leagues[id] }, t, found)
          },
          h(Crest, { team: t, size: 40 }),
          h("b", null, t.name),
          h(Icon, { name: "star", size: 18, fill: Boolean(found) })
        );
      })
  );
}

export function FollowPage({ sport, league, choose, followed, follows, follow, region, needle }) {
  const count = (s) => follows.filter((f) => sportOf(f.leagueId) === s).length;
  const list = sport ? leaguesOf(sport, followed, region).filter(hasScoreboard) : [];
  const id = list.includes(league) ? league : list[0];
  const rail = (key, icon, label, n) =>
    h(
      "button",
      {
        type: "button",
        key,
        "aria-pressed": sport === key,
        onClick: () => choose({ sport: key, league: "" })
      },
      h(Icon, { name: icon, size: 20, fill: icon === "star" }),
      h("span", null, label),
      n > 0 && h("small", null, n)
    );
  return [
    h("h2", { key: "title", class: "lsp-h2" }, "Pick Your Teams"),
    h("p", { key: "text", class: "lsp-soft" }, "Followed teams and leagues fill My Sports."),
    h(
      "div",
      { key: "body", class: "lsp-follow" },
      h(
        Rail,
        { class: "lsp-followrail", current: sport },
        rail("", "star", "Following", follows.length),
        sportsOrder(region).map((s) => rail(s, s === "more" ? "more" : s, sports[s], count(s)))
      ),
      sport
        ? h(
            "div",
            null,
            h(
              Rail,
              { class: "lsp-pills", current: id },
              list.map((l) =>
                h(
                  "button",
                  {
                    type: "button",
                    key: l,
                    class: "lsp-pill",
                    "aria-pressed": l === id,
                    onClick: () => choose({ sport, league: l })
                  },
                  leagues[l]
                )
              )
            ),
            h(
              "header",
              { class: "lsp-followhead" },
              h("h3", null, leagues[id]),
              h(FollowPill, { id, follows, follow })
            ),
            h(Teams, { key: id, id, follows, follow, needle })
          )
        : h(
            "div",
            { class: "lsp-following" },
            follows.length
              ? follows.map((f) =>
                  h(
                    "div",
                    { key: f.id },
                    f.kind === "team"
                      ? h(Crest, { team: f, size: 40 })
                      : h(Mark, { id: f.leagueId, name: leagues[f.leagueId] || f.name, size: 40 }),
                    h(
                      "span",
                      null,
                      h("b", null, f.kind === "team" ? f.name : leagues[f.leagueId] || f.name),
                      h(
                        "small",
                        null,
                        f.kind === "team" ? leagues[f.leagueId] || "Team" : "Every game"
                      )
                    ),
                    h(
                      "button",
                      {
                        type: "button",
                        class: "lsp-pill",
                        "aria-label": `Unfollow ${f.name || leagues[f.leagueId]}`,
                        onClick: () =>
                          follow(
                            { leagueId: f.leagueId, league: f.name },
                            f.kind === "team" ? f : null,
                            f
                          )
                      },
                      "Unfollow"
                    )
                  )
                )
              : h("p", { class: "lsp-note" }, "Nothing followed yet. Pick a sport to choose teams.")
          )
    )
  ];
}
