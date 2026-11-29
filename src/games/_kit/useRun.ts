import { useState } from "react";
import { markPlayed } from "../../lib/progress";
import { play } from "../../lib/sound";
import { readBest, saveBest } from "./best";

/** The play → result → play again loop: finish() saves the best, marks the game played and shows the result. */
export function useRun<X = undefined>(slug: string, bestKey: string, higher = true) {
  const [key, setKey] = useState(0);
  const [end, setEnd] = useState<{ score: number; best: number; newBest: boolean; extra?: X } | null>(null);
  const finish = (score: number, extra?: X) => {
    const newBest = (higher ? score > 0 : score > 0) && saveBest(bestKey, score, higher);
    markPlayed(slug);
    play(newBest ? "chord" : "reveal");
    setEnd({ score, best: readBest(bestKey) ?? score, newBest, extra });
  };
  const replay = () => { setEnd(null); setKey((k) => k + 1); };
  return { key, end, finish, replay };
}
