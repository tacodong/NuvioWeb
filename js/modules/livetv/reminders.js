// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
import { useEffect, useState } from "preact/hooks";
import { sportsId } from "./sports.js";

const CHANGED = "livetv:reminder";
export async function reminderKey(getAccount, profile, game) {
  return `livetv:reminder:${await sportsId("reminder", await getAccount(), profile, game.id)}`;
}

/** A game's local reminder: `ready` once it can be read here, `on`, and `toggle`. */
export function useReminder({ game, profile, getAccount }) {
  const [key, setKey] = useState("");
  const [on, setOn] = useState(false);
  useEffect(() => {
    let active = true;
    const read = () =>
      reminderKey(getAccount, profile, game)
        .then((k) => {
          if (!active) return;
          setOn(Boolean(localStorage.getItem(k)));
          setKey(k);
        })
        .catch(() => {});
    void read();
    // The same game can be on several cards and on its own page at once.
    addEventListener(CHANGED, read);
    return () => {
      active = false;
      removeEventListener(CHANGED, read);
    };
  }, [game.id]);
  function toggle() {
    try {
      if (on) localStorage.removeItem(key);
      else localStorage.setItem(key, String(game.start));
      dispatchEvent(new Event(CHANGED));
    } catch {
      // Reminders need local storage; the bell simply stays as it is.
    }
  }
  return { ready: Boolean(key), on, toggle };
}
