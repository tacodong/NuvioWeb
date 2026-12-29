// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
// The app's side of Multiview: its addons, and the pill that says which streams are waiting.
import { ProfileManager } from "../../core/profile/profileManager.js";
import { addonRepository } from "../../data/repository/addonRepository.js";
import { catalogRepository } from "../../data/repository/catalogRepository.js";
import { streamRepository } from "../../data/repository/streamRepository.js";
import { Platform } from "../../platform/index.js";
import { liveTvEnabled } from "./entry.js";
import { canJoin, createTray, liveCatalogs, paneLimit, streamTile } from "./multiviewTray.js";

export const tray = createTray({ owner: () => String(ProfileManager.getActiveProfileId()) });
export const multiviewOffered = () => liveTvEnabled && Platform.isBrowser() && paneLimit() > 0;
export const canAddToMultiview = (type, stream) => multiviewOffered() && canJoin(type, stream);

const ANSWERS = {
  added: "Added to Multiview",
  already: "Already in Multiview",
  full: "Multiview is full. Remove a stream first."
};
/** Adds an addon's stream and returns what to tell the viewer. */
export function addToMultiview(stream, title, open) {
  const answer = tray.add(streamTile(stream, title));
  showPill(open);
  return ANSWERS[answer];
}

let pill = null;
function showPill(open) {
  if (!pill) {
    pill = document.createElement("div");
    pill.className = "multiview-pill";
    pill.setAttribute("role", "status");
    const go = document.createElement("button");
    const clear = document.createElement("button");
    go.type = clear.type = "button";
    clear.textContent = "Clear";
    go.onclick = () => pill.open();
    clear.onclick = () => tray.clear();
    pill.append(go, clear);
    document.body.append(pill);
    tray.subscribe((tiles) => {
      pill.hidden = !tiles.length;
      go.textContent = `Open Multiview (${tiles.length})`;
    });
  }
  pill.open = open;
  const tiles = tray.list();
  pill.hidden = !tiles.length;
  pill.firstChild.textContent = `Open Multiview (${tiles.length})`;
}

const PAGE_FAILED = "This addon isn’t answering. Try again later.";
export const multiviewSources = {
  catalogs: async () => liveCatalogs(await addonRepository.getInstalledAddons()),
  async items(catalog, extraArgs, skip, signal) {
    const answer = await catalogRepository.getCatalog({ ...catalog, extraArgs, skip, signal });
    if (answer.status !== "success") throw new Error(PAGE_FAILED);
    return answer.data;
  },
  /** Calls `found(tiles)` each time another addon answers. */
  async streams(item, signal, found) {
    const type = item.type || item.catalogType;
    let tiles = [];
    const take = (groups) => {
      for (const stream of (groups || []).flatMap((g) => g.streams)) {
        if (/^https?:/i.test(stream.url || "") && !tiles.some((t) => t.id === stream.url))
          tiles = [...tiles, streamTile(stream, item.name)];
      }
      if (!signal.aborted) found(tiles);
    };
    const answer = await streamRepository.getStreamsFromAllAddons(type, item.id, {
      itemId: item.id,
      title: item.name,
      signal,
      onChunk: (chunk) => take(chunk.data)
    });
    take(answer?.data);
  }
};
