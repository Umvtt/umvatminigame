import type { Game } from "./types";

/**
 * ADD NEW GAMES HERE.
 *
 * 1. Create src/games/<slug>/index.tsx with a default-exported React component.
 * 2. Add an entry below with `component: () => import("./<slug>")`.
 * 3. Draw it a little line illustration in src/components/Art.tsx and set `art`.
 *
 * Entries without `component` are listed as "Not done yet".
 */
export const games: Game[] = [
  {
    slug: "dont-let-go",
    title: "Don't Let Go",
    description: "Hold the button down. The page will try to talk you out of it.",
    art: "hold",
    tags: ["willpower"],
    component: () => import("./dont-let-go"),
  },
  {
    slug: "make-a-moon",
    title: "Make a Moon",
    description: "Throw moons at a planet and see how many you can keep in orbit.",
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
    description: "Guess how many dots flashed up. At the end you find out if you guess high or low.",
    art: "dots",
    tags: ["perception"],
    component: () => import("./ballpark"),
  },
  {
    slug: "elevator",
    title: "Elevator",
    description: "Ride up twelve floors with a stranger holding a huge plant. Try not to make it weird.",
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
    description: "Change the folds, throw it, and see how far it goes.",
    art: "plane",
    tags: ["physics"],
  },
  {
    slug: "pixel-hunt",
    title: "Pixel Hunt",
    description: "One pixel on the screen is a slightly different colour. Find it.",
    art: "pixel",
    tags: ["attention"],
  },
];

export const getGame = (slug: string) => games.find((g) => g.slug === slug);
