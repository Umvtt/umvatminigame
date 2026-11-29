import { readJSON, writeJSON } from "../../lib/storage";

/** A saved personal best. `higher` says whether bigger is better. Returns true for a new best. */
export function saveBest(key: string, value: number, higher = true): boolean {
  const prev = readJSON<number | null>(key, null);
  const better = prev === null || (higher ? value > prev : value < prev);
  if (better) writeJSON(key, value);
  return better;
}

export const readBest = (key: string) => readJSON<number | null>(key, null);
