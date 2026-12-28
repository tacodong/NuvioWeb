// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
import { h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { Icon } from "./icons.js";
import { IconButton } from "./parts.js";

const POLL_MS = 2000;
const POLL_LIMIT = 60;
const TYPES = [
  ["xtream", "Xtream login"],
  ["m3u", "M3U link"]
];
const FIELDS = {
  xtream: [
    ["server", "Server address", "http://example.com:8080", "url"],
    ["username", "Username", "", "text"],
    ["password", "Password", "", "password"]
  ],
  m3u: [["url", "Playlist link", "https://example.com/playlist.m3u", "url"]]
};

/** One line per playlist: channels once it has loaded, otherwise what is happening. */
export function playlistStatus(source, checking) {
  if (source?.channelCount) {
    const n = source.channelCount;
    return `${n.toLocaleString("en-US")} ${n === 1 ? "channel" : "channels"}`;
  }
  if (source?.error) return "Couldn’t load. Check the details, or try again later.";
  if (checking) return "Loading channels…";
  return source ? "No channels found" : "Not loaded yet";
}

function Row({ name, detail, status, failed, onRemove, busy }) {
  const [asking, setAsking] = useState(false);
  return h(
    "li",
    { class: "ltv-pl" },
    h("span", { class: "ltv-gicon" }, h(Icon, { name: "list", size: 17 })),
    h(
      "span",
      { class: "ltv-gtext" },
      h("b", null, name),
      detail && h("small", null, detail),
      h("small", { class: failed ? "ltv-error" : "" }, status)
    ),
    onRemove &&
      (asking
        ? h(
            "span",
            { class: "ltv-pl-ask" },
            h(
              "button",
              { type: "button", class: "ltv-chip ltv-danger", disabled: busy, onClick: onRemove },
              "Remove"
            ),
            h(
              "button",
              { type: "button", class: "ltv-chip", onClick: () => setAsking(false) },
              "Keep"
            )
          )
        : h(IconButton, {
            icon: "close",
            label: `Remove ${name}`,
            onClick: () => setAsking(true)
          }))
  );
}

/** Add and remove the signed-in account's own playlists. `first` is the empty Live TV screen. */
export function Playlists({ api, signal, first, back, onSources }) {
  const [mine, setMine] = useState(null);
  const [sources, setSources] = useState([]);
  const [type, setType] = useState("xtream");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [round, setRound] = useState(0);
  const [checking, setChecking] = useState(false);
  const form = useRef(null);

  useEffect(() => {
    let active = true;
    let timer;
    let tries = 0;
    async function check() {
      try {
        // Sources can take a few seconds to answer; show the saved list first.
        const list = await api.playlists();
        if (!active) return;
        setMine(list);
        setChecking(true);
        const rows = await api.sources();
        if (!active) return;
        setSources(rows);
        const waiting = list.some((p) => {
          const row = rows.find((s) => s.id === p.sourceId);
          return !row || (!row.channelCount && !row.error);
        });
        setChecking(waiting && tries < POLL_LIMIT);
        if (waiting && tries++ < POLL_LIMIT) timer = setTimeout(check, POLL_MS);
      } catch (e) {
        if (!active || signal.aborted) return;
        setChecking(false);
        setMine((list) => list || []);
        setError(e.message);
      }
    }
    void check();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [round]);

  async function run(work) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await work();
      if (!signal.aborted) setRound((n) => n + 1);
    } catch (e) {
      if (!signal.aborted) setError(e.message);
    } finally {
      if (!signal.aborted) setBusy(false);
    }
  }
  function submit(event) {
    event.preventDefault();
    const values = Object.fromEntries(
      [...new FormData(event.currentTarget)]
        .map(([key, value]) => [key, String(value).trim()])
        .filter(([, value]) => value)
    );
    void run(async () => {
      await api.addPlaylist({ type, ...values });
      form.current?.reset();
    });
  }

  const own = new Set((mine || []).map((p) => p.sourceId));
  const others = sources.filter((s) => !own.has(s.id));
  const ready = sources.some((s) => s.channelCount);
  return h(
    "div",
    { class: "ltv-page" },
    h(
      "header",
      { class: "ltv-head" },
      back && h(IconButton, { icon: "back", label: "Back", onClick: back }),
      h("h1", { class: "ltv-title" }, first ? "Live TV" : "Playlists")
    ),
    first &&
      h(
        "p",
        { class: "ltv-status" },
        "Add your own IPTV playlist to start watching. Only your account can see it."
      ),
    mine &&
      (mine.length || others.length) > 0 &&
      h(
        "ul",
        { class: "ltv-pls", "aria-live": "polite" },
        mine.map((p) => {
          const row = sources.find((s) => s.id === p.sourceId);
          return h(Row, {
            key: p.id,
            name: p.name,
            detail: p.host,
            status: playlistStatus(row, checking),
            failed: !!row?.error && !row.channelCount,
            busy,
            onRemove: () => run(() => api.removePlaylist(p.id))
          });
        }),
        others.map((s) =>
          h(Row, {
            key: s.id,
            name: s.label || "Playlist",
            detail: "Managed outside this page",
            status: playlistStatus(s, false)
          })
        )
      ),
    ready &&
      h(
        "button",
        { type: "button", class: "ltv-chip ltv-primary", onClick: onSources },
        "Watch Live TV"
      ),
    h(
      "form",
      { ref: form, class: "ltv-form", onSubmit: submit, autoComplete: "off" },
      h("h2", null, "Add a playlist"),
      h(
        "div",
        { class: "ltv-seg", role: "group", "aria-label": "Playlist type" },
        TYPES.map(([id, label]) =>
          h(
            "button",
            { type: "button", key: id, "aria-pressed": type === id, onClick: () => setType(id) },
            label
          )
        )
      ),
      h(
        "label",
        null,
        "Name",
        h("input", { name: "name", required: true, maxLength: 80, placeholder: "My IPTV" })
      ),
      FIELDS[type].map(([name, label, placeholder, kind]) =>
        h(
          "label",
          { key: name },
          label,
          h("input", {
            name,
            type: kind === "password" ? "password" : "text",
            inputMode: kind === "url" ? "url" : undefined,
            required: true,
            maxLength: 2048,
            placeholder,
            autoComplete: kind === "password" ? "new-password" : "off",
            autoCapitalize: "none",
            autoCorrect: "off",
            spellcheck: false
          })
        )
      ),
      h(
        "label",
        null,
        "TV guide link (optional)",
        h("input", {
          name: "guideUrl",
          type: "text",
          inputMode: "url",
          maxLength: 2048,
          placeholder: "Usually found automatically",
          autoComplete: "off",
          autoCapitalize: "none",
          spellcheck: false
        })
      ),
      error && h("p", { role: "alert", class: "ltv-error" }, error),
      h(
        "button",
        { type: "submit", class: "ltv-chip ltv-primary", disabled: busy },
        busy ? "Saving…" : "Add playlist"
      )
    )
  );
}
