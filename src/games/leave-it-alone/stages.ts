/** Seconds of undisturbed time needed for each stage (shared with the collection page). */
export const STAGES: [number, string][] = [
  [0, "A seed"],
  [20, "A sprout"],
  [60, "A seedling"],
  [150, "A young plant"],
  [300, "Budding"],
  [480, "Flowering"],
  [720, "In full bloom"],
];
export const GROWN_KEY = "leave-it-alone:grown";
export const stageIndex = (grown: number) => STAGES.reduce((idx, [t], i) => (grown >= t ? i : idx), 0);
