// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
import { AccessRequest } from "./access.js";
import { SportsHub } from "./hub.js";
import { h, render } from "preact";
import { useEffect, useState } from "preact/hooks";
import { createClient } from "./api.js";

const styles = `
#liveTv main { overflow:auto; height:100%; box-sizing:border-box; padding:5vh 6vw; background:#101115; color:#fff; font: 18px/1.5 system-ui,sans-serif; }
#liveTv h1 { margin:1rem 0; font-size:2em; }
#liveTv label { display:inline-grid; margin:0 1rem 1rem 0; max-width:100%; gap:.4rem; }
#liveTv button, #liveTv select, #liveTv input { font:inherit; color:inherit; background:#27292f; border:1px solid #464952; border-radius:.6rem; padding:.65rem 1rem; cursor:pointer; min-width:0; text-align:left; }
#liveTv button:hover, #liveTv :focus { background:#383c48; outline:2px solid var(--secondary-color, white); }
#liveTv .channels { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(100%,16rem),1fr)); gap:.7rem; margin:1rem 0; }
#liveTv .channels button { overflow-wrap:anywhere; }
#liveTv form { display:grid; max-width:32rem; gap:.5rem; }
#liveTv form input, #liveTv textarea { cursor:text; font:inherit; padding:.65rem; border-radius:.6rem; color:inherit; background:#27292f; }
#liveTv button[aria-pressed=true] { background:#d2e6fe;color:#101115; }
#liveTv .tv-row { display:flex; align-items:center; gap:.65rem; flex-wrap:wrap; margin:1rem 0; }
#liveTv .tv-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,17rem),1fr)); gap:1rem; }
#liveTv details,#liveTv .tv-grid section { background:#1b1d23; padding:1rem; border-radius:.75rem; margin:.5rem 0; }
#liveTv summary { cursor:pointer; font-weight:600; }
#liveTv .channels strong,#liveTv .score { display:block; margin:.5rem 0; }
#liveTv .score { font-size:2em; }
#liveTv video { width:min(100%,35rem); background:#000; }
#liveTv :disabled { opacity:.65; cursor:wait; }
`;

function picker(title, rows, selected, change, disabled) {
  return h(
    "label",
    null,
    title,
    h(
      "select",
      { disabled, onChange: (e) => change(e.currentTarget.value) },
      rows.map((row) =>
        h(
          "option",
          { key: row.id, value: row.id, selected: row.id === selected },
          row.label || row.name
        )
      )
    )
  );
}

function Guide({ api, signal, back, play, ...controls }) {
  const [sports, setSports] = useState(false);
  const [sources, setSources] = useState([]);
  const [groups, setGroups] = useState([]);
  const [source, setSource] = useState("");
  const [group, setGroup] = useState("");
  const [channels, setChannels] = useState([]);
  const [status, setStatus] = useState("Loading sources…");
  const [error, setError] = useState("");
  const [playing, setPlaying] = useState(false);
  const [limit, setLimit] = useState(60);
  const [retry, setRetry] = useState(0);
  const visibleGroups = groups.filter((row) => row.sourceId === source);
  const groupId = group || visibleGroups[0]?.id;

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        // Sources can trigger a lineup sync. Wait before requesting groups.
        const rows = await api.sources();
        const categories = rows.length ? await api.groups() : [];
        if (!active) return;
        setSources(rows);
        setGroups(categories);
        setSource(rows[0]?.id || "");
        setStatus(rows.length ? "" : "No sources available.");
      } catch (e) {
        if (active) {
          setStatus("");
          setError(e.message);
        }
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [retry]);

  useEffect(() => {
    if (!groupId) return;
    let active = true;
    setStatus("Loading channels…");
    api
      .channels(groupId)
      .then((rows) => {
        if (!active) return;
        setChannels(rows);
        setStatus(rows.length ? "" : "No channels in this group.");
      })
      .catch((e) => {
        if (active) {
          setStatus("");
          setError(e.message);
        }
      });
    return () => {
      active = false;
    };
  }, [groupId]);

  function selectGroup(id) {
    setChannels([]);
    setLimit(60);
    setError("");
    setStatus("");
    setGroup(id);
  }
  async function tune(channel, programmeId) {
    if (playing) return;
    setPlaying(true);
    setError("");
    try {
      const url = await api.playback(channel.id, programmeId);
      if (!signal.aborted) await play(url, channel.name);
    } catch (e) {
      if (!signal.aborted) setError(e.message);
    } finally {
      if (!signal.aborted) setPlaying(false);
    }
  }
  return h(
    "main",
    null,
    h("style", null, styles),
    h("button", { onClick: back }, "← Back"),
    h("h1", null, "Live TV"),
    sources.length > 0 &&
      h(
        "div",
        { class: "tv-row" },
        ["Channels", "Sports Hub"].map((title, index) =>
          h(
            "button",
            {
              key: title,
              disabled: playing,
              "aria-pressed": sports === Boolean(index),
              onClick: () => {
                setSports(Boolean(index));
                setError("");
              }
            },
            title
          )
        )
      ),
    sports && h(SportsHub, { api, tune, playing, ...controls }),
    !sports &&
      sources.length > 0 &&
      picker(
        "Source",
        sources,
        source,
        (id) => {
          setSource(id);
          selectGroup("");
        },
        playing
      ),
    !sports && groupId && picker("Channel group", visibleGroups, groupId, selectGroup, playing),
    !sports && source && !groupId && h("p", null, "No groups for this source."),
    h("p", { role: "status" }, playing ? "Opening channel…" : sports ? "" : status),
    error &&
      h(
        "div",
        { role: "alert" },
        h("p", null, error),
        !sources.length && h(AccessRequest),
        h(
          "button",
          {
            onClick: () => {
              setSports(false);
              selectGroup("");
              setSource("");
              setSources([]);
              setStatus("Loading sources…");
              setRetry(retry + 1);
            }
          },
          "Reload sources"
        )
      ),
    !sports &&
      h(
        "div",
        { class: "channels" },
        channels
          .slice(0, limit)
          .map((channel) =>
            h(
              "button",
              { key: channel.id, disabled: playing, onClick: () => tune(channel) },
              [channel.number, channel.name].filter(Boolean).join(" · ")
            )
          )
      ),
    !sports &&
      channels.length > limit &&
      h("button", { onClick: () => setLimit(limit + 60) }, "Show more channels")
  );
}

export function mount(container, { getToken, ...controls }) {
  const controller = new AbortController();
  const { signal } = controller;
  render(
    h(Guide, {
      api: createClient(getToken, signal, { profile: controls.profile }),
      signal,
      ...controls
    }),
    container
  );
  return () => {
    controller.abort();
    render(null, container);
  };
}
