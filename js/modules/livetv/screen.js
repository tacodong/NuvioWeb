// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
import { loadStreamingLibs } from "../../runtime/loadStreamingLibs.js";
import { ProfileManager } from "../../core/profile/profileManager.js";
import { AuthManager } from "../../core/auth/authManager.js";
import { SessionStore } from "../../core/storage/sessionStore.js";
import { ScreenUtils } from "../../ui/navigation/screen.js";

async function getToken() {
  if (SessionStore.isAnonymousSession || !(await AuthManager.refreshSessionIfNeeded())) return null;
  return SessionStore.accessToken;
}

export function createLiveTvScreen(getRouter) {
  return {
    async mount() {
      const container = document.createElement("div");
      container.id = "liveTv";
      container.className = "screen";
      this.container = container;
      document.getElementById("app").appendChild(container);
      ScreenUtils.show(container);
      container.textContent = "Loading Live TV…";
      try {
        const { mount } = await import("/livetv.bundle.js");
        if (this.container !== container) return;
        container.textContent = "";
        this.unmount = mount(container, {
          getToken,
          loadHls: () => loadStreamingLibs({ dash: false }),
          bindBack: (handler) => {
            this.innerBack = handler;
          },
          profile: ProfileManager.getActiveProfileId(),
          getAccount: () => AuthManager.getEffectiveUserId(),
          back: () => getRouter().back(),
          play: (streamUrl, playerTitle) =>
            getRouter().navigate("player", {
              streamUrl,
              playerTitle,
              handoffReturnRoute: "liveTv",
              startFromBeginning: true,
              returnToStreamOnBack: false
            })
        });
      } catch {
        container.textContent = "Live TV could not load. ";
        const back = document.createElement("button");
        back.textContent = "Go back";
        back.onclick = () => getRouter().back();
        container.appendChild(back);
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
