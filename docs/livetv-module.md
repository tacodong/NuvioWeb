# Optional Live TV module

Live TV is off by default. This fork adds a catalog screen and a small live player, not a TV provider. It needs an independently configured Live TV API and an authorized, signed-in account. The frontend does not grant access.

## Enable a deployment

Use the browser-public configuration mechanism in [environment.md](environment.md). Set `NUVIO_LIVETV_ENABLED=true` in `local.properties` before `npm run build`, or in the Compose `.env` before recreating the container. For a separately generated `nuvio.env.js`, include `NUVIO_LIVETV_ENABLED: "true"` in `globalThis.__NUVIO_ENV__` alongside the existing public settings. Reload the page. Remove the key or set it to `false` to disable the screen. The flag intentionally requires runtime configuration; an unavailable runtime file does not opt in via the baked fallback.

Serve the app at the HTTPS origin root. Never put provider credentials, server keys or private account configuration in the runtime file. The default static preview and Nginx image do not implement the pilot API.

## Mount and playback

The desktop navigation and sidebar offer **Live TV** before Settings. The `liveTv` route creates `#liveTv.screen` under `#app`. Only opening that route imports `/livetv.bundle.js`, which contains Preact, hooks, scoped styles and the API client. The shell does not precache this bundle. Leaving the screen aborts pending fetches and unmounts the view.

1. Before each JSON request, `AuthManager.refreshSessionIfNeeded()` refreshes the existing session if needed. `SessionStore.accessToken` reads the Supabase token from local storage (`access_token`). No second auth client or token store is used. JSON requests use a same-origin bearer and refuse redirects.
2. Load `GET /api/livetv/sources` first because it can trigger synchronization. Filter `/api/livetv/groups` by the selected `sourceId`, then fetch `/api/livetv/channels?groupId=…` for one group (or `?q=…` for Search). Render another 60 channels at a time on demand.
3. Selecting a channel posts `{ channelId, mode: "live" }` to `/api/livetv/playback`. The response sets a secure, HttpOnly session cookie scoped to the relay path. Only a root-relative `/api/livetv/play/{22-character-session-id}/index.m3u8` is accepted. Resolve it against the current origin, without query parameters, provider URLs or bearer headers.
4. A live channel opens in the module's own full-screen player (see [Live player](#live-player)), over the page it was picked on. Past shows, and "Open in the other player" after a failure, go to the app's player: `js/modules/livetv/screen.js` calls `Router.navigate("player", { streamUrl, playerTitle, startFromBeginning: true, returnToStreamOnBack: false, handoffReturnRoute: "liveTv" })`, and Back returns to the catalog. HLS playlist and segment requests rely on same-origin cookies, which external players cannot be assumed to share.

## Same-origin hosting contract

The pilot Node service is separate from this repository. Its `createPilotServer({ config, dataDir, distDir })` accepts the built `dist/` as its static root. It dispatches `/api/livetv/*` before files and SPA fallback, checks bearer authorization for catalog/session creation, and handles cookie-authenticated `/play/` relay requests. The existing relay may remux some inputs; the module does not request video transcoding.

**Do not replace the existing static directory blindly.** The pilot server extracts a required Content-Security-Policy meta tag from the old index. This app's index does not provide that tag. Before direct Node hosting, adapt the host's CSP handling for this shell, workers, media and configured services, and verify its static MIME types and cache policy. Keep `nuvio.env.js` and the unversioned module revalidated. Alternatively serve `dist/` via the existing static host and route `/api/livetv/` unchanged to the pilot service under the same HTTPS origin. Preserve cookies, authorization, range requests and streaming responses; never cache private API responses or send them to SPA fallback. Keep other upstream service routes on their respective backends. Neither host change is included here.

## Live TV home and TV Guide

The screens follow Nuvio+IPTV's **Modern** desktop interface (`modern.js`, `tvguide.js`, `home.js`), drawn with the host theme's CSS variables and scoped under `.ltv` (`styles.js`, `modernStyles.js`). Both pages share a top bar (Guide, Channels, search, tools, playlist) and the group list.

- **TV Guide** has a details panel, a group column that can be hidden and a time axis that pans freely. It loads 12 hours at a time and moves that window as you reach its edge, from the longest channel archive (one to seven days) back to three days ahead. The bar has day, now, Earlier and Later buttons; Page Up and Page Down move two hours. A live show tunes the channel, an archived one with `catchup` replays it, and any other opens its details.
- **Channels** has the groups, the group's channels and a card for the highlighted channel. **Options** (or a right click) offers Watch, Start over, favorites and Past shows by day.
- Below 1100 px the details card gives way to a button on each row; below 900 px the groups become a scrolling row and menus open from the bottom.
- Not ported from the desktop app: programme artwork, the preview window (off by default there), quality badges, group and channel editing, recording and the display settings. Channel names wrap instead of being cut.

- `GET /api/livetv/guide?channelIds=…&from=…&to=…` loads now/next for the visible channels, at most 200 IDs per request and a 12-hour window (`epg.js` holds the window, placement and now/next maths).
- `GET /api/livetv/channels?favorites=1` lists the profile's favorites, in order, and `PUT`/`DELETE /api/livetv/favorites/{channelId}` back the star on each row. Sources, groups, channels, favorites and Sports requests carry `X-Nuvio-Profile`, because the server may apply that profile's favorites, hidden groups and channels, names and followed teams from Nuvio+IPTV's saved setup. Eight seconds after opening and then every minute, the page asks for `sources?snapshot=1` and reloads its lists in place if `syncRevision` changed. Recents stay in local storage (`livetv:recent:<profile>`).
- Channel `logo` paths (`/api/livetv/logo/{channelId}`) sit behind the bearer API, so an `<img>` cannot load them directly. `logos.js` fetches visible logos (IntersectionObserver, six at a time) with the same `Authorization` header, keeps them as object URLs for the life of the screen and revokes them on unmount. Channels without a logo, or whose logo fails, show their initials.
- On the web, `screen.js` renders the host's floating navigation above the module (`renderDesktopNavigation`) and the module leaves room for it; the `#liveTv` screen is the only page scroll container, the group rail scrolls on its own and the TV Guide grid scrolls inside a fixed-height panel.
- **Recently watched** is local to the browser and profile (`livetv:recent:{profile}`, 20 channels, no stream URLs). The last screen and group are kept in session storage so Back from the player returns to them. Arrow keys move focus spatially inside the module for TV remotes.

## Live player

`live.js` is the screen, `livePlayback.js` the stream, `liveKeys.js` the key and channel rules (tested in `live.test.mjs`) and `liveStyles.js` the styles. It follows Nuvio+IPTV's Android TV play bar, with its desktop app's rules for mouse and keyboard.

- One `<video>` stays for the whole visit, so sound, full screen and mute carry over between channels. Safari plays HLS itself; other browsers use the app's hls.js. The page behind is hidden and inert, and its lineup and score checks wait.
- **Up** and **Down** (or Page Up and Page Down, and the bar's buttons) move through the list the channel was picked from. Presses within 200 ms open only the last channel, and requests to the host go out one at a time because each new stream ends the account's previous one.
- Digits tune by number: up to five, 1.3 seconds after the last one or at once with Enter. The current list is searched first, then `GET /api/livetv/channels?q=…&number=…`. A host that ignores `number` answers the plain search, which holds the same channel.
- **Backspace** returns to the previous channel, **Left** opens the channel list, **Right** shows what is on, **Space** pauses, **M** mutes, **F** is full screen, **G** opens the guide, **Escape** closes. The bar hides after five seconds.
- **More** has the previous channel, audio tracks, captions, favorites, Watch from the start, the sleep timer and Reload.
- A failed stream is opened again after one and three seconds, then the player says so. A stream ended by the host (401) is not reopened by itself: two devices on one account would keep taking it from each other.
- Not ported, because a browser or this host cannot do them: recording, audio delay, and backup copies of a channel outside Sports. The channel list has Recents and Favorites, so there is no separate Quick Channels shelf.

## Multiview

Several addon streams side by side, opened from the **Multiview** button in Sports, from **Watch in Multiview** in the live player's **More** menu, or by right-clicking a stream and choosing **Add to Multiview**. Nothing plays until it is opened. `multiview.js` is the screen (route `multiview`), `multiviewTray.js` the chosen streams, `multiviewRules.js` the stream, strain and key rules (tested in `multiview.test.mjs`), `multiviewHost.js` the app side with the "Open Multiview" button, and `multiviewStyles.js` the styles.

- Up to four streams on a computer with a mouse, two on tablets and TVs, and none on phones (a screen under 700 px on its short side).
- Addon streams go straight from their source to the browser. Only one Live TV channel can join, because the host allows one stream per account; picking another replaces it.
- It plays HLS and files the browser can open. Torrents, DASH, MPEG-TS and streams that need request headers a browser cannot send are refused in their own tile, with **Open by itself** for the app's player. The others carry on.
- One stream has the sound. HLS quality follows the size of the tile when the stream offers several.
- If frames are lost or streams stall for about 15 seconds, the last silent stream is paused with a **Play again** button. After ten seconds behind another tab only the stream with sound goes on.
- Keys: **1** to **4** move the sound, **M** mutes, **F** is full screen, **Escape** or **Backspace** goes back.
- The chosen streams are kept in memory only, because their addresses are often private, and are dropped when the profile changes. The router never keeps this screen alive under another one, so leaving it stops every video.

## Sports Hub and game pages

Open **Live TV → Sports**. The pages follow Nuvio+IPTV's current **Modern** interface on Android TV, in the same proportions: its 1200-wide design scales with the window, and folds to a tablet and a phone layout.

- **My Sports** opens with a spotlight that follows the highlighted card (pointer or focus), beside five rows of that league's table. Below are the live and today's games of everything followed, the coming days, and a row per followed team and league that starts at its next game, with earlier results to the left. Without follows, Sports opens on All Events.
- **All Events** shows one day within a week of today (Eastern time; starts display in local time): live, upcoming and finished games, with a side panel for the highlighted game on wide windows. The round buttons narrow it to one sport, and a league opens its own page. **Tables**, **All leagues** and **Pick Your Teams** (follow and unfollow) open on top, and Back returns. **Networks** lists today's matched channels.
- A game opens as a sheet over the page, with its channels or replays, score by period, form, table and details in tabs. Form is only requested when its tab opens.
- Four card designs (Split, Gradient, Stacked, Tiles) can be picked on the first visit and from the cards button. The choice and hidden scores are kept per profile in this browser (`livetv:sportsCards:<profile>`, `livetv:sportsHide:<profile>`).
- `sports.js` holds the data side, `hub.js` the pages, `browse.js` tables, leagues and following, `cards.js` and `cardColors.js` the card designs, `game.js` the game sheet, and `sportsStyles.js` the styles.

**How much is asked of the public feed.** It takes one league and one day per request, and at most six run at once. My Sports covers three days back to six days ahead of followed leagues, including the leagues of followed teams, for at most 20 leagues and 80 requests. With more than eight leagues, the days furthest from today are dropped first. Follows past the twentieth league stay listed and open their own page. All Events asks for 16 leagues (followed ones first, then the best known), one sport for 12, and a league page for one. Answers are reused for 45 seconds for yesterday and today and ten minutes for other days, until **Refresh**. While a game is on and the tab is visible, only the league days with a game under way are asked for again, every 45 seconds. Only the chosen day's games go to the channel matcher.

- `GET /api/livetv/sports/context` returns guide-only events, networks, follows and the lineup generation, not a complete scoreboard. `leagues.js` lists the 220 competition identifiers accepted by the pilot catalog, including the guide-only ones. Reconcile these identifiers when the server contract changes.
- The public scoreboard, recent results, team lists and league tables come directly from `https://site.api.espn.com` and the international cricket panel from `https://site.web.api.espn.com`. Allow those hosts in `connect-src` for public scores. Requests omit credentials and referrers and reject redirects. They time out after ten seconds and stop at six MiB. Provider availability, league coverage and CORS are not guaranteed. Failed scoreboard loads leave the guide view usable. Crests and league marks load from `https://a.espncdn.com` (allow it in `img-src`); without them the module draws short letters.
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

| File and lines                                                                         | Purpose                                                             |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `js/ui/components/desktopNavigation.js:5–6,28`                                         | Conditional desktop item                                            |
| `js/ui/components/sidebarNavigation.js:7–8,38`                                         | Conditional sidebar item and action                                 |
| `js/ui/navigation/router.js:4–6,214,481`                                               | Register the optional route and recognize its player history return |
| `js/ui/screens/player/playerScreen.js:9117,9174`                                       | Accept the catalog as the history or fallback Back destination      |
| `js/ui/screens/stream/streamScreen.js`, `css/components.css`, `res/values/strings.xml` | Add to Multiview in the stream menu, and its floating button        |
| `scripts/build.mjs:501–513`                                                            | Build separate ESM entry; keep its import external to the shell     |
| `scripts/envProperties.mjs:21`                                                         | Allowlist the public switch                                         |
| `docker-compose.yml:10`, `docker/nginx-entrypoint.d/40-nuvio-env.sh:76`                | Pass the switch to the runtime writer                               |
| `package.json:69`, `package-lock.json:27,3468`                                         | Preact dependency and resolution                                    |

## Verification

Run `npm ci && npm test && npm run lint && npm run build`. The `pretest` script (`package.json:25`, `scripts/build.mjs:19–27`) uses `scripts/test.properties` and `.cache/test-dist/` so a fresh checkout can run the bundle checks before its deployment build. `scripts/envProperties.test.mjs:96,117` and `scripts/remuxAssets.test.mjs:8–9,57` read that isolated output. The local-time and file-age fixtures in `js/core/tmdb/tmdbPersonService.test.mjs:39–41` and `services/remux-bridge/handle.test.mjs:223–226` avoid timezone and filesystem-clock dependencies.

On a configured host, check that a disabled deployment makes no module request. Enable it, open Live TV, switch source and group, play a channel and use Back. Check the network panel for a same-origin playlist and segments, no bearer on media requests, and no private data in shared caches.

Verify the Schedule, My Sports, Networks and unmatched games against a real lineup. Check game-to-schedule focus, previews and replay in both native HLS and HLS.js browsers.

## Credits

The Live TV catalog, Sports Hub, game pages and pre-game Overview are modelled on the design and behaviour of **Nuvio+IPTV by homelessbrian** (GPL-3.0): [Android TV](https://github.com/homelessbrian/NuvioPlusIPTV) and [Mobile](https://github.com/homelessbrian/NuvioPlusIPTV-Mobile). The browser implementation is written in Preact; the Sports card proportions and colour maths (`cards.js`, `cardColors.js`) are adapted from the Android TV application. The public competition IDs and display names in `leagues.js` reflect the Mobile-derived catalog exposed by the pilot's sports matching contract.
