import { formatSeconds } from "../lib/format";
import { readJSON, readNumber } from "../lib/storage";
import { GROWN_KEY, STAGES, stageIndex } from "./leave-it-alone/stages";
import type { Game } from "./types";

/**
 * ADD NEW GAMES HERE.
 *
 * 1. Create src/games/<slug>/index.tsx with a default-exported React component.
 * 2. Add an entry below with `component: () => import("./<slug>")`.
 * 3. Draw it a little line illustration in src/components/Art.tsx and set `art`.
 * 4. Optionally give it `howTo` steps, a `length`, an `accent` and a `record` summary.
 *
 * Entries without `component` are listed as "Not done yet".
 */
export const games: Game[] = [
  {
    slug: "dont-let-go",
    accent: "neutral",
    length: "As long as you like",
    howTo: ["Press and hold the button (mouse, finger or space bar).", "Ignore everything the page says to you.", "Let go whenever you give in."],
    record: () => { const b = readNumber("dont-let-go:best"); return b > 0 ? `Best ${formatSeconds(b)}` : null; },
    title: "Don't Let Go",
    description: "Hold the button down. The page will try to talk you out of it.",
    art: "hold",
    tags: ["willpower"],
    component: () => import("./dont-let-go"),
  },
  {
    slug: "make-a-moon",
    accent: "blue",
    length: "2 min",
    howTo: ["Press somewhere in space and pull back, like a slingshot.", "Let go to launch. The dotted line shows where it will go.", "Keep as many moons orbiting at once as you can."],
    record: () => { const b = readNumber("make-a-moon:best"); return b > 0 ? `Best ${b} in orbit` : null; },
    title: "Make a Moon",
    description: "Throw moons at a planet and see how many you can keep in orbit.",
    art: "orbit",
    tags: ["physics"],
    component: () => import("./make-a-moon"),
  },
  {
    slug: "leave-it-alone",
    accent: "green",
    length: "12 min, spread out",
    howTo: ["Keep this tab open.", "Don't move your pointer over the plant, click, type or scroll.", "It grows a little for every second of stillness, and remembers."],
    record: () => { const g = readNumber(GROWN_KEY); return g > 0 ? `${STAGES[stageIndex(g)][1]} (${stageIndex(g) + 1}/${STAGES.length})` : null; },
    title: "Leave It Alone",
    description: "A plant that only grows while you don't touch anything.",
    art: "sprout",
    tags: ["patience"],
    component: () => import("./leave-it-alone"),
  },
  {
    slug: "ballpark",
    accent: "coral",
    length: "2 min",
    howTo: ["Dots appear for just over a second. Don't count, just look.", "Type how many you think there were.", "After eight rounds, see whether you guess high or low."],
    record: () => { const e = readJSON<number | null>("ballpark:best-error", null); return e !== null ? `Best: within ${Math.round(e * 100)}%` : null; },
    title: "Ballpark",
    description: "Guess how many dots flashed up. At the end you find out if you guess high or low.",
    art: "dots",
    tags: ["perception"],
    component: () => import("./ballpark"),
  },
  {
    slug: "elevator",
    accent: "rose",
    length: "1 min",
    howTo: ["Ride from floor 1 to floor 12.", "When the stranger talks, pick what to say. Wait too long and you say nothing.", "Every choice moves the awkwardness. There are five endings."],
    record: () => { const f = readJSON<string[]>("elevator:endings", []); return f.length ? `${f.length} of 5 endings` : null; },
    title: "Elevator",
    description: "Ride up twelve floors with a stranger holding a huge plant. Try not to make it weird.",
    art: "elevator",
    tags: ["story"],
    component: () => import("./elevator"),
  },
  {
    slug: "internal-clock",
    title: "Internal Clock",
    description: "Stop a timer you can't see at exactly 10, 30 or 60 seconds. How long is your inner minute?",
    art: "clock",
    tags: ["perception"],
    accent: "violet",
    length: "1 min",
    howTo: ["Pick 10, 30 or 60 seconds.", "Press start. There's no clock on screen.", "Press stop (or Space) when you think the time is up."],
    record: () => {
      const h = readJSON<{ target: number; got: number }[]>("internal-clock:history", []);
      if (!h.length) return null;
      return `Best: off by ${(Math.min(...h.map((a) => Math.abs(a.got - a.target) / a.target)) * 100).toFixed(1)}%`;
    },
    component: () => import("./internal-clock"),
  },
  {
    slug: "paper-plane-lab",
    title: "Paper Plane Lab",
    description: "Change the wings and the nose weight, throw it, and see how far it goes.",
    art: "plane",
    tags: ["physics"],
    accent: "sky",
    length: "2 min",
    howTo: ["Set the wing size, nose weight and throw angle.", "Hold the throw button; let go when the power meter is high.", "Light noses stall, heavy ones dive. Find the sweet spot."],
    record: () => { const b = readNumber("paper-plane-lab:best"); return b > 0 ? `Best ${b.toFixed(1)} m` : null; },
    component: () => import("./paper-plane-lab"),
  },
  {
    slug: "pixel-hunt",
    title: "Pixel Hunt",
    description: "One tile is a slightly different colour. Find it, ten times, faster each time.",
    art: "pixel",
    tags: ["attention"],
    accent: "amber",
    length: "1 min",
    howTo: ["One tile is a slightly different colour. Click it.", "Each round has more tiles and a subtler difference.", "Wrong clicks add 3 seconds. Lowest total time wins."],
    record: () => { const b = readJSON<number | null>("pixel-hunt:best", null); return b !== null ? `Best ${b.toFixed(1)}s` : null; },
    component: () => import("./pixel-hunt"),
  },
  {
    slug: "raindrop-race",
    title: "Raindrop Race",
    description: "Pick a raindrop and watch it race down the window. Pure luck. Somehow tense.",
    art: "rain",
    tags: ["luck"],
    accent: "teal",
    length: "30 sec",
    howTo: ["Pick one of the five raindrops.", "Watch. Drops stick, slip, and speed up when they swallow smaller ones.", "First to the bottom wins."],
    record: () => { const s = readJSON<{ races: number; wins: number }>("raindrop-race:stats", { races: 0, wins: 0 }); return s.races ? `${s.wins} wins in ${s.races}` : null; },
    component: () => import("./raindrop-race"),
  },
];

export const getGame = (slug: string) => games.find((g) => g.slug === slug);
