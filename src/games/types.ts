import type { ComponentType } from "react";

/** Each game gets a quiet accent colour of its own (see .accent-* in styles.css). */
export type Accent = "neutral" | "coral" | "blue" | "green" | "rose" | "violet" | "sky" | "amber" | "teal";

export type Game = {
  /** URL slug: the game lives at /play/<slug> */
  slug: string;
  title: string;
  description: string;
  /** Short steps shown next to the game: what to do, in order. */
  howTo?: string[];
  /** Rough play length, e.g. "1 min". */
  length?: string;
  /** Key of an illustration in src/components/Art.tsx */
  art: string;
  accent: Accent;
  /** Lazy-loaded game component. Omit for an unfinished game. */
  component?: () => Promise<{ default: ComponentType }>;
  tags?: string[];
  /** Your record in this game, read from its saved data (or null if none yet). */
  record?: () => string | null;
};
