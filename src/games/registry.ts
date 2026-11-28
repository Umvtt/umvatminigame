import type { Game } from "./types";

/**
 * ADD NEW GAMES HERE.
 *
 * 1. Create src/games/<slug>/index.tsx with a default-exported React component.
 * 2. Add an entry below with `component: () => import("./<slug>")`.
 * 3. Draw it a little line illustration in src/components/Art.tsx and set `art`.
 *
 * Entries without `component` are listed as "In development".
 */
export const games: Game[] = [
  {
    slug: "dont-let-go",
    title: "Don't Let Go",
    description: "Hold the button. Everything on this page will try to make you stop.",
    art: "hold",
    tags: ["willpower"],
    component: () => import("./dont-let-go"),
  },
  {
    slug: "make-a-moon",
    title: "Make a Moon",
    description: "Fling moons into orbit. How many can you keep circling at once?",
    art: "orbit",
    tags: ["physics"],
    component: () => import("./make-a-moon"),
  },
  {
    slug: "leave-it-alone",
    title: "Leave It Alone",
    description: "A plant that only grows while you don't touch anything.",
    art: "sprout",
    tags: ["patience"],
    component: () => import("./leave-it-alone"),
  },
  {
    slug: "ballpark",
    title: "Ballpark",
    description: "Guess how many dots you just saw. Find out how your brain rounds.",
    art: "dots",
    tags: ["perception"],
    component: () => import("./ballpark"),
  },
  {
    slug: "elevator",
    title: "Elevator",
    description: "Twelve floors. One stranger. One very large plant. Say something.",
    art: "elevator",
    tags: ["story"],
    component: () => import("./elevator"),
  },
  {
    slug: "internal-clock",
    title: "Internal Clock",
    description: "Stop the timer at exactly a minute, without seeing it.",
    art: "clock",
    tags: ["perception"],
  },
  {
    slug: "paper-plane-lab",
    title: "Paper Plane Lab",
    description: "Adjust the folds, throw, and chase a distance record.",
    art: "plane",
    tags: ["physics"],
  },
  {
    slug: "pixel-hunt",
    title: "Pixel Hunt",
    description: "Somewhere in this colour is one pixel that's slightly wrong.",
    art: "pixel",
    tags: ["attention"],
  },
];

export const getGame = (slug: string) => games.find((g) => g.slug === slug);
