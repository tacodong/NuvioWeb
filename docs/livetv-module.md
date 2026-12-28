# Optional Live TV module

Live TV is off by default. This fork adds a catalog screen, not a second player or a TV provider. It needs an independently configured Live TV API and an authorized, signed-in account. The frontend does not grant access.

## Enable a deployment

Use the browser-public configuration mechanism in [environment.md](environment.md). Set `NUVIO_LIVETV_ENABLED=true` in `local.properties` before `npm run build`, or in the Compose `.env` before recreating the container. For a separately generated `nuvio.env.js`, include `NUVIO_LIVETV_ENABLED: "true"` in `globalThis.__NUVIO_ENV__` alongside the existing public settings. Reload the page. Remove the key or set it to `false` to disable the screen. The flag intentionally requires runtime configuration; an unavailable runtime file does not opt in via the baked fallback.

Serve the app at the HTTPS origin root. Never put provider credentials, server keys or private account configuration in the runtime file. The default static preview and Nginx image do not implement the pilot API.

## Mount and playback

The desktop navigation and sidebar offer **Live TV** before Settings. The `liveTv` route creates `#liveTv.screen` under `#app`. Only opening that route imports `/livetv.bundle.js`, which contains Preact, hooks, scoped styles and the API client. The shell does not precache this bundle. Leaving the screen aborts pending fetches and unmounts the view.

1. Before each JSON request, `AuthManager.refreshSessionIfNeeded()` refreshes the existing session if needed. `SessionStore.accessToken` reads the Supabase token from local storage (`access_token`). No second auth client or token store is used. JSON requests use a same-origin bearer and refuse redirects.
2. Load `GET /api/livetv/sources` first because it can trigger synchronization. Filter `/api/livetv/groups` by the selected `sourceId`, then fetch `/api/livetv/channels?groupId=…` for one group (or `?q=…` for Search). Render another 60 channels at a time on demand.
3. Selecting a channel posts `{ channelId, mode: "live" }` to `/api/livetv/playback`. The response sets a secure, HttpOnly session cookie scoped to the relay path. Only a root-relative `/api/livetv/play/{22-character-session-id}/index.m3u8` is accepted. Resolve it against the current origin, without query parameters, provider URLs or bearer headers.
4. `js/modules/livetv/screen.js` calls `Router.navigate("player", { streamUrl, playerTitle, startFromBeginning: true, returnToStreamOnBack: false, handoffReturnRoute: "liveTv" })`. `PlayerScreen` uses `params.streamUrl` directly and constructs a candidate if none was supplied. HLS playlist and segment requests rely on same-origin cookies. External players cannot be assumed to share those cookies. Back returns to the catalog. No React or additional playback engine is bundled. Optional inline previews use native HLS or the app’s existing HLS library.

## Same-origin hosting contract

The pilot Node service is separate from this repository. Its `createPilotServer({ config, dataDir, distDir })` accepts the built `dist/` as its static root. It dispatches `/api/livetv/*` before files and SPA fallback, checks bearer authorization for catalog/session creation, and handles cookie-authenticated `/play/` relay requests. The existing relay may remux some inputs; the module does not request video transcoding.

**Do not replace the existing static directory blindly.** The pilot server extracts a required Content-Security-Policy meta tag from the old index. This app's index does not provide that tag. Before direct Node hosting, adapt the host's CSP handling for this shell, workers, media and configured services, and verify its static MIME types and cache policy. Keep `nuvio.env.js` and the unversioned module revalidated. Alternatively serve `dist/` via the existing static host and route `/api/livetv/` unchanged to the pilot service under the same HTTPS origin. Preserve cookies, authorization, range requests and streaming responses; never cache private API responses or send them to SPA fallback. Keep other upstream service routes on their respective backends. Neither host change is included here.

## Live TV home and TV Guide

The screens follow Nuvio+IPTV's **Modern** desktop interface (`modern.js`, `tvguide.js`, `home.js`), drawn with the host theme's CSS variables and scoped under `.ltv` (`styles.js`, `modernStyles.js`). Both pages share a top bar (Guide, Channels, search, tools, playlist) and the group list.

- **TV Guide** has a details panel, a group column that can be hidden and a time axis that pans freely. It loads 12 hours at a time and moves that window as you reach its edge, from the longest channel archive (one to seven days) back to three days ahead. The bar has day, now, Earlier and Later buttons; Page Up and Page Down move two hours. A live show tunes the channel, an archived one with `catchup` replays it, and any other opens its details.
- **Channels** has the groups, the group's channels and a card for the highlighted channel. **Options** (or a right click) offers Watch, Start over, favorites and Past shows by day.
- Below 1100 px the details card gives way to a button on each row; below 900 px the groups become a scrolling row and menus open from the bottom.
- Not ported from the desktop app: programme artwork, the preview window (off by default there), quality badges, group and channel editing, recording, multi-view and the display settings. Channel names wrap instead of being cut.

- `GET /api/livetv/guide?channelIds=…&from=…&to=…` loads now/next for the visible channels, at most 200 IDs per request and a 12-hour window (`epg.js` holds the window, placement and now/next maths).
- `GET /api/livetv/favorites` and `PUT`/`DELETE /api/livetv/favorites/{channelId}` (with `X-Nuvio-Profile`) back the star on each row and the Favorites group. The server returns channel IDs only, so the module keeps each profile's favourite channel details in local storage (`livetv:favorites:<profile>`) and drops entries the server no longer lists.
- Channel `logo` paths (`/api/livetv/logo/{channelId}`) sit behind the bearer API, so an `<img>` cannot load them directly. `logos.js` fetches visible logos (IntersectionObserver, six at a time) with the same `Authorization` header, keeps them as object URLs for the life of the screen and revokes them on unmount. Channels without a logo, or whose logo fails, show their initials.
- On the web, `screen.js` renders the host's floating navigation above the module (`renderDesktopNavigation`) and the module leaves room for it; the `#liveTv` screen is the only page scroll container, the group rail scrolls on its own and the TV Guide grid scrolls inside a fixed-height panel.
- **Recently watched** is local to the browser and profile (`livetv:recent:{profile}`, 20 channels, no stream URLs). The last screen and group are kept in session storage so Back from the player returns to them. Arrow keys move focus spatially inside the module for TV remotes.

## Sports Hub and game pages

Open **Live TV → Sports**. **My Sports** shows a featured-game carousel, a league table, a row of this week's games for each followed league and recent results plus upcoming games for each followed team; it loads up to four followed leagues' public scoreboards from three days back to six days ahead (the public feed rejects multi-day `dates` ranges, so each day is a separate request, four at a time, and a failed day is skipped); with no follows it shows today's games for the default league, and only today's games are sent to the channel matcher. **All Events** combines guide events with one selected competition for a chosen date within seven days of today (Eastern time); individual starts display in local time. **Following** lists and removes follows; **Networks** opens today's matched channels. Search filters the visible games, the eye button hides scores, and Refresh updates the snapshot. Select **Guide only** to skip the public feed.

- `GET /api/livetv/sports/context` returns guide-only events, networks, follows and the lineup generation, not a complete scoreboard. `leagues.js` lists the 220 competition identifiers accepted by the pilot catalog, including the guide-only ones. Reconcile these identifiers when the server contract changes.
- The public scoreboard, recent results, league tables and available standings come directly from `https://site.api.espn.com` and the international cricket panel from `https://site.web.api.espn.com`. Allow those hosts in `connect-src` for public scores. Requests omit credentials and referrers and reject redirects. They time out after ten seconds and stop at six MiB. Provider availability, league coverage and CORS are not guaranteed. Failed scoreboard loads leave the guide view usable. While a game is on and the tab is visible, live leagues refresh every 45 seconds. Crests and league marks load from `https://a.espncdn.com` (allow it in `img-src`); without them the module draws short letters.
- `POST /api/livetv/sports/match` submits only the permitted event fields, at most 100 games per batch. A generation conflict refreshes context and retries once. Sports requests send `X-Nuvio-Profile` from the active profile. Following a team or league uses `PUT` or `DELETE` on `/api/livetv/sports/follows/{id}`. Reminders are local to this account, profile and browser and appear while the matching schedule is open around start time; they are not push notifications.
- Open a game even if it has no matched channel. The page has a same-day switcher, team colors, scores, channel copies and on-demand live preview. Full playback still uses the app player. A finished game’s live button opens the current broadcast, not the replay. Start over and Replay use `mode: "catchup"` with the matched programme ID while the archive is available.
- The pre-game Overview shows the start, event note or title, listed networks, venue, team records, available standings and prior results from the preceding week. Hide scores suppresses results and standings. Missing fields are omitted rather than estimated. The module does not claim parity with native-only statistics, highlights or notifications.

## Playlists

**Playlists** in the Live TV tool row lists the account's playlists and adds or removes its own. An account without any sees the same form as its Live TV screen. The host stores them; the module keeps no provider login.

- `GET /api/livetv/playlists` returns `{ id, sourceId, name, type, host, guide }` rows, never logins. A host without this route (404) keeps the read-only screens.
- `POST /api/livetv/playlists` takes `{ type: "xtream", name, server, username, password }` or `{ type: "m3u", name, url }`, each with an optional `guideUrl`. `DELETE /api/livetv/playlists/{id}` removes one. Known refusals (`playlist_invalid`, `playlist_limit`, `too_many_changes`, `guest_streams_busy`) have their own message.
- After a change the screen polls `/sources` for up to two minutes until each playlist has channels or an error.

A host can also require a site-wide access code. It then answers API calls with `401 { "error": "site_access_required" }`, and the module reloads so the host can show its own code page.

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

## Verification

Run `npm ci && npm test && npm run lint && npm run build`. The `pretest` script (`package.json:25`, `scripts/build.mjs:19–27`) uses `scripts/test.properties` and `.cache/test-dist/` so a fresh checkout can run the bundle checks before its deployment build. `scripts/envProperties.test.mjs:96,117` and `scripts/remuxAssets.test.mjs:8–9,57` read that isolated output. The local-time and file-age fixtures in `js/core/tmdb/tmdbPersonService.test.mjs:39–41` and `services/remux-bridge/handle.test.mjs:223–226` avoid timezone and filesystem-clock dependencies.

On a configured host, check that a disabled deployment makes no module request. Enable it, open Live TV, switch source and group, play a channel and use Back. Check the network panel for a same-origin playlist and segments, no bearer on media requests, and no private data in shared caches.

Verify the Schedule, My Sports, Networks and unmatched games against a real lineup. Check game-to-schedule focus, previews and replay in both native HLS and HLS.js browsers.

## Credits

The Live TV catalog, Sports Hub, game pages and pre-game Overview are modelled on the design and behaviour of **Nuvio+IPTV by homelessbrian** (GPL-3.0): [Android TV](https://github.com/homelessbrian/NuvioPlusIPTV) and [Mobile](https://github.com/homelessbrian/NuvioPlusIPTV-Mobile). The browser implementation is written from scratch in Preact, not copied from either application. The public competition IDs and display names in `leagues.js` reflect the Mobile-derived catalog exposed by the pilot's sports matching contract.
