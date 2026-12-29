// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
import { loadStreamingLibs } from "../../runtime/loadStreamingLibs.js";
import { ProfileManager } from "../../core/profile/profileManager.js";
import { AuthManager } from "../../core/auth/authManager.js";
import { SessionStore } from "../../core/storage/sessionStore.js";
import { ScreenUtils } from "../../ui/navigation/screen.js";
import { Platform } from "../../platform/index.js";
import {
  bindDesktopNavigationEvents,
  renderDesktopNavigation
} from "../../ui/components/desktopNavigation.js";
import { getSidebarProfileState } from "../../ui/components/sidebarNavigation.js";
import { multiviewOffered, multiviewSources, tray } from "./multiviewHost.js";
import { channelTile, paneLimit } from "./multiviewTray.js";

async function getToken() {
  if (SessionStore.isAnonymousSession || !(await AuthManager.refreshSessionIfNeeded())) return null;
  return SessionStore.accessToken;
}

// The Sports route mounts the same module straight into the Sports hub.
export function createLiveTvScreen(getRouter, route = "liveTv") {
  return {
    async mount() {
      const container = document.createElement("div");
      container.id = route;
      container.className = "screen";
      this.container = container;
      document.getElementById("app").appendChild(container);
      ScreenUtils.show(container);
      // The browser shell's floating navigation, as the other root screens draw it.
      const browser = Platform.isBrowser();
      const multiview = route === "multiview";
      const openMultiview = () => getRouter().navigate("multiview");
      const nav = document.createElement("div");
      const root = document.createElement("div");
      root.className = "livetv-root";
      root.textContent = "Loading Live TV…";
      container.append(nav, root);
      const drawNav = (profile) => {
        if (!browser || multiview || this.container !== container) return;
        nav.innerHTML = renderDesktopNavigation({ selectedRoute: route, profile });
        bindDesktopNavigationEvents(container);
      };
      drawNav(null);
      if (browser && !multiview) getSidebarProfileState().then(drawNav, () => {});
      try {
        const { mount } = await import("/livetv.bundle.js");
        if (this.container !== container) return;
        root.textContent = "";
        this.unmount = mount(root, {
          hostNavigation: browser,
          startRoute: route === "liveTv" ? null : route,
          ...(multiview
            ? { tray, limit: paneLimit(), sources: multiviewSources }
            : multiviewOffered() && {
                openMultiview,
                toMultiview: (channel) => {
                  tray.add(channelTile(channel));
                  openMultiview();
                }
              }),
          immersive: (on) => {
            nav.hidden = on;
          },
          openSports: () => getRouter().navigate("sports"),
          getToken,
          loadHls: () => loadStreamingLibs({ dash: false }),
          bindBack: (handler) => {
            this.innerBack = handler;
          },
          profile: ProfileManager.getActiveProfileId(),
          getAccount: () => AuthManager.getEffectiveUserId(),
          back: () => getRouter().back(),
          play: (streamUrl, playerTitle, requestHeaders = null) =>
            getRouter().navigate("player", {
              streamUrl,
              playerTitle,
              requestHeaders,
              handoffReturnRoute: route,
              startFromBeginning: true,
              returnToStreamOnBack: false
            })
        });
      } catch {
        root.textContent = "Live TV could not load. ";
        const back = document.createElement("button");
        back.textContent = "Go back";
        back.onclick = () => getRouter().back();
        root.appendChild(back);
      }
    },
    consumeBackRequest() {
      if (!this.innerBack) return false;
      this.innerBack();
      return true;
    },
    cleanup() {
      this.innerBack = null;
      this.unmount?.();
      this.unmount = null;
      this.container?.remove();
      this.container = null;
    }
  };
}
