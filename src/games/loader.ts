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

const ART_KEYS = ["ant", "anthill", "anthouse", "bat", "bell", "bobber", "book", "box", "branch", "broom", "bubble", "bubble-tough", "bush", "button-base", "button-cap", "car-a", "car-b", "car-c", "cart", "cloud-1", "cloud-2", "cloud-3", "cone", "crate", "crumb", "drop", "elv-door-l", "elv-door-r", "elv-frame", "elv-stranger-comfortable", "elv-stranger-fine", "elv-stranger-laugh", "elv-stranger-unbearable", "elv-stranger-uneasy", "eyes", "ferry", "fishside", "gull-down", "gull-up", "hand", "kettle", "lamp", "leafy", "loaf-burnt", "loaf-gold", "loaf-raw", "marble", "moon", "moth-a", "moth-b", "pier", "pin", "plane", "planet", "plank", "plant-0", "plant-1", "plant-2", "plant-3", "plant-4", "plant-5", "plant-6", "plantpot", "potjar", "puddle", "rock", "scoop-choc", "scoop-cream", "scoop-mint", "scoop-pink", "shiptop", "simit", "snowball", "spider", "stone-flat", "stone-lumpy", "stone-round", "stopwatch", "teapot", "tiptoe", "trafficlight", "tuft", "walker", "whirl", "wiltpot"];

/** Fetch every game's code and every picture once the page is idle, so nothing pops in later. */
export function preloadAll() {
  for (const g of games) preload(g);
  const base = import.meta.env.BASE_URL;
  for (const name of new Set(games.map((g) => g.art))) new Image().src = `${base}art/${name}.webp`;
  for (const name of ART_KEYS) new Image().src = `${base}game-art/${name}.webp`;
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
