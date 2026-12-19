# Optional Live TV module

Live TV is off by default. This fork adds a catalog screen, not a second player or a TV provider. It needs an independently configured Live TV API and an authorized, signed-in account. The frontend does not grant access.

## Enable a deployment

Use the browser-public configuration mechanism in [environment.md](environment.md). Set `NUVIO_LIVETV_ENABLED=true` in `local.properties` before `npm run build`, or in the Compose `.env` before recreating the container. For a separately generated `nuvio.env.js`, include `NUVIO_LIVETV_ENABLED: "true"` in `globalThis.__NUVIO_ENV__` alongside the existing public settings. Reload the page. Remove the key or set it to `false` to disable the screen. The flag intentionally requires runtime configuration; an unavailable runtime file does not opt in via the baked fallback.

Serve the app at the HTTPS origin root. Never put provider credentials, server keys or private account configuration in the runtime file. The default static preview and Nginx image do not implement the pilot API.

## Mount and playback

The desktop navigation and sidebar offer **Live TV** before Settings. The `liveTv` route creates `#liveTv.screen` under `#app`. Only opening that route imports `/livetv.bundle.js`, which contains Preact, hooks, scoped styles and the API client. The shell does not precache this bundle. Leaving the screen aborts pending fetches and unmounts the view.

1. Before each JSON request, `AuthManager.refreshSessionIfNeeded()` refreshes the existing session if needed. `SessionStore.accessToken` reads the Supabase token from local storage (`access_token`). No second auth client or token store is used. JSON requests use a same-origin bearer and refuse redirects.
2. Load `GET /api/livetv/sources` first because it can trigger synchronization. Filter `/api/livetv/groups` by the selected `sourceId`, then fetch `/api/livetv/channels?groupId=…` for one group. Render another 60 channels at a time on demand.
3. Selecting a channel posts `{ channelId, mode: "live" }` to `/api/livetv/playback`. The response sets a secure, HttpOnly session cookie scoped to the relay path. Only a root-relative `/api/livetv/play/{22-character-session-id}/index.m3u8` is accepted. Resolve it against the current origin, without query parameters, provider URLs or bearer headers.
4. `js/modules/livetv/screen.js` calls `Router.navigate("player", { streamUrl, playerTitle, startFromBeginning: true, returnToStreamOnBack: false, handoffReturnRoute: "liveTv" })`. `PlayerScreen` uses `params.streamUrl` directly and constructs a candidate if none was supplied. HLS playlist and segment requests rely on same-origin cookies. External players cannot be assumed to share those cookies. Back returns to the catalog. No React, custom video element or additional playback engine is bundled.

## Same-origin hosting contract

The pilot Node service is separate from this repository. Its `createPilotServer({ config, dataDir, distDir })` accepts the built `dist/` as its static root. It dispatches `/api/livetv/*` before files and SPA fallback, checks bearer authorization for catalog/session creation, and handles cookie-authenticated `/play/` relay requests. The existing relay may remux some inputs; the module does not request video transcoding.

**Do not replace the existing static directory blindly.** The pilot server extracts a required Content-Security-Policy meta tag from the old index. This app's index does not provide that tag. Before direct Node hosting, adapt the host's CSP handling for this shell, workers, media and configured services, and verify its static MIME types and cache policy. Keep `nuvio.env.js` and the unversioned module revalidated. Alternatively serve `dist/` via the existing static host and route `/api/livetv/` unchanged to the pilot service under the same HTTPS origin. Preserve cookies, authorization, range requests and streaming responses; never cache private API responses or send them to SPA fallback. Keep other upstream service routes on their respective backends. Neither host change is included here.

## Upstream integration points

Line numbers refer to this phase's source, not generated output.

| File and lines                                                          | Purpose                                                             |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `js/ui/components/desktopNavigation.js:5–6,28`                          | Conditional desktop item                                            |
| `js/ui/components/sidebarNavigation.js:7–8,38`                          | Conditional sidebar item and action                                 |
| `js/ui/navigation/router.js:4–6,214,481`                                | Register the optional route and recognize its player history return |
| `js/ui/screens/player/playerScreen.js:9117,9174`                        | Accept the catalog as the history or fallback Back destination      |
| `scripts/build.mjs:501–513`                                             | Build separate ESM entry; keep its import external to the shell     |
| `scripts/envProperties.mjs:21`                                          | Allowlist the public switch                                         |
| `docker-compose.yml:10`, `docker/nginx-entrypoint.d/40-nuvio-env.sh:76` | Pass the switch to the runtime writer                               |
| `package.json:69`, `package-lock.json:27,3468`                          | Preact dependency and resolution                                    |

## Verification and next phase

Run `npm ci && npm test && npm run lint && npm run build`. The `pretest` script (`package.json:25`, `scripts/build.mjs:19–27`) uses `scripts/test.properties` and `.cache/test-dist/` so a fresh checkout can run the bundle checks before its deployment build. `scripts/envProperties.test.mjs:96,117` and `scripts/remuxAssets.test.mjs:8–9,57` read that isolated output. The local-time and file-age fixtures in `js/core/tmdb/tmdbPersonService.test.mjs:39–41` and `services/remux-bridge/handle.test.mjs:223–226` avoid timezone and filesystem-clock dependencies.

On a configured host, check that a disabled deployment makes no module request. Enable it, open Live TV, switch source and group, play a channel and use Back. Check the network panel for a same-origin playlist and segments, no bearer on media requests, and no private data in shared caches.

Phase 2: add a Sports Hub backed by `/api/livetv/sports/`, game pages that map available broadcasts to the same playback handoff, and access-request entry for users without a lineup. Keep public request submission separate from authenticated JSON calls and privileged review. Confirm ingress rules and account approval behavior before enabling that flow.
