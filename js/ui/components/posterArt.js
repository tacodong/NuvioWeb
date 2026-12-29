/**
 * Posters that fail. A card tries each picture it has, then shows the title on
 * a plain card. An empty address and one that no longer loads end the same way.
 *
 * The title is drawn by CSS from `data-art-title`, so a card that has its
 * picture carries no extra element.
 */
function escapeAttribute(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** The addresses worth trying, in order: no blanks, no repeats. */
export function posterSources(...sources) {
  return [
    ...new Set(
      sources
        .map((source) => String(source ?? "").trim())
        .filter((source) => source && !/^(null|undefined)$/i.test(source))
    )
  ];
}

export const posterArtFailed =
  "var q=(this.dataset.fallbackSrcs||'').split('|').filter(Boolean);var next=q.shift();" +
  "if(next){this.dataset.fallbackSrcs=q.join('|');this.src=decodeURIComponent(next);return;}" +
  "this.dataset.artworkState='error';this.parentElement&&this.parentElement.classList.add('is-art-missing');";

/** Attributes for the element around the picture. */
export function posterFrameAttributes(className, title, sources) {
  return `class="${className}${sources.length ? "" : " is-art-missing"}" data-art-title="${escapeAttribute(title)}"`;
}

/** Attributes that give a picture its other addresses and its last resort. */
export function posterFallbackAttributes(sources) {
  const rest = sources
    .slice(1)
    .map((source) => encodeURIComponent(source))
    .join("|");
  return `${rest ? `data-fallback-srcs="${escapeAttribute(rest)}" ` : ""}onerror="${posterArtFailed}"`;
}

/** The picture itself, or nothing when there is none to try. */
export function posterImage(className, sources) {
  return sources.length
    ? `<img class="${className}" src="${escapeAttribute(sources[0])}" alt="" loading="lazy" decoding="async" draggable="false" ${posterFallbackAttributes(sources)} />`
    : "";
}
