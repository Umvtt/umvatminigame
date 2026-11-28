import type { CSSProperties } from "react";
import { games } from "./games/registry";
import type { Game } from "./games/types";

/** Typed helper for inline CSS custom properties: style={vars({ "--i": 2 })} */
export const vars = (o: Record<string, string | number>) => o as CSSProperties;

/** Catalogue number, e.g. "01". */
export const numberOf = (game: Game) => String(games.indexOf(game) + 1).padStart(2, "0");

export const playableGames = () => games.filter((g) => g.component);

/** One game per day, the same for everyone on that date. */
export function dailyPick(date = new Date()): Game {
  const list = playableGames();
  const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return list[h % list.length];
}

/** Something else to play: prefer games you haven't finished yet, then the least recently played. */
export function suggestNext(current: string | null, played: Record<string, { plays: number; last: number }>): Game | null {
  const others = playableGames().filter((g) => g.slug !== current);
  if (!others.length) return null;
  return [...others].sort((a, b) => (played[a.slug]?.last ?? 0) - (played[b.slug]?.last ?? 0))[0];
}
