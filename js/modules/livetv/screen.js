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
    cleanup() {
      this.unmount?.();
      this.unmount = null;
      this.container?.remove();
      this.container = null;
    }
  };
}
