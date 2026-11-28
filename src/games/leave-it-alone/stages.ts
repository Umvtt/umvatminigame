import { tx } from "../../lib/i18n";

/** Seconds of undisturbed time needed for each stage (shared with the collection page). */
export const STAGES = (): [number, string][] => tx<[number, string][]>([
  [0, "A seed"],
  [20, "A sprout"],
  [60, "A seedling"],
  [150, "A young plant"],
  [300, "Budding"],
  [480, "Flowering"],
  [720, "In full bloom"],
], [
  [0, "Bir tohum"],
  [20, "Bir filiz"],
  [60, "Bir fide"],
  [150, "Genç bir bitki"],
  [300, "Tomurcuklanıyor"],
  [480, "Çiçek açıyor"],
  [720, "Tam çiçekte"],
]);
export const GROWN_KEY = "leave-it-alone:grown";
export const stageIndex = (grown: number) => STAGES().reduce((idx, [t], i) => (grown >= t ? i : idx), 0);
