import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import { games } from "./registry";
import type { Game } from "./types";

/**
 * Game code is split per game. We fetch it in the background after the first page loads,
 * so opening a game never shows a loading screen (and page transitions stay smooth).
 */
const ready = new Map<string, ComponentType>();
const lazies = new Map<string, LazyExoticComponent<ComponentType>>();

export function preload(game: Game) {
  if (!game.component || ready.has(game.slug)) return;
  game.component().then((m) => ready.set(game.slug, m.default)).catch(() => {});
}

export function preloadAll() {
  for (const g of games) preload(g);
}

/** The game's component: the real one if it's already loaded, otherwise a lazy wrapper. */
export function gameComponent(game: Game): ComponentType | null {
  if (!game.component) return null;
  const loaded = ready.get(game.slug);
  if (loaded) return loaded;
  let l = lazies.get(game.slug);
  if (!l) {
    l = lazy(game.component);
    lazies.set(game.slug, l);
  }
  return l;
}
