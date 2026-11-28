import { useSyncExternalStore } from "react";
import { readJSON, writeJSON } from "./storage";

/**
 * A light, local record of which games you've finished at least once and when.
 * Each game keeps its own scores; this only counts plays so the collection can
 * say "new" or "played 3 times" and suggest something you haven't tried.
 */
type Played = Record<string, { plays: number; last: number }>;
const KEY = "doodad:played";
let state: Played = readJSON<Played>(KEY, {});
const subs = new Set<() => void>();

export function markPlayed(slug: string) {
  const prev = state[slug];
  state = { ...state, [slug]: { plays: (prev?.plays ?? 0) + 1, last: Date.now() } };
  writeJSON(KEY, state);
  subs.forEach((f) => f());
}

export function usePlayed() {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      // keep other tabs in sync
      const onStorage = (e: StorageEvent) => {
        if (e.key === KEY) { state = readJSON<Played>(KEY, {}); cb(); }
      };
      window.addEventListener("storage", onStorage);
      return () => { subs.delete(cb); window.removeEventListener("storage", onStorage); };
    },
    () => state,
    () => state,
  );
}
