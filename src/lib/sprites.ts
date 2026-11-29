/**
 * Pen-drawn game pieces (public/game-art/<name>.webp), loaded once.
 * In dark mode they're shown inverted, as chalk on a dark board, matching the game pictures.
 */
const base = import.meta.env.BASE_URL;
/** "foo" is a game piece (public/game-art/foo.webp); "art:foo" reuses a game picture (public/art/foo.webp). */
export const gameArt = (name: string) => (name.startsWith("art:") ? `${base}art/${name.slice(4)}.webp` : `${base}game-art/${name}.webp`);

type Entry = { img: HTMLImageElement; dark?: HTMLCanvasElement };
const cache = new Map<string, Entry>();

function entry(name: string): Entry {
  let e = cache.get(name);
  if (!e) {
    const img = new Image();
    img.decoding = "async";
    img.src = gameArt(name);
    e = { img };
    cache.set(name, e);
  }
  return e;
}

/** Start loading these now (e.g. when a game mounts). */
export const loadSprites = (names: string[]) => names.forEach(entry);

export const isDark = () => typeof window !== "undefined" && !window.matchMedia("(prefers-color-scheme: light)").matches;

/** The drawable image for the current theme, or null while it's still loading. */
export function sprite(name: string, dark = isDark()): CanvasImageSource | null {
  const e = entry(name);
  if (!e.img.complete || !e.img.naturalWidth) return null;
  if (!dark) return e.img;
  if (!e.dark) {
    const c = document.createElement("canvas");
    c.width = e.img.naturalWidth;
    c.height = e.img.naturalHeight;
    const x = c.getContext("2d")!;
    x.drawImage(e.img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height);
    const p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      // same as CSS invert(0.88)
      for (let k = 0; k < 3; k++) p[i + k] = p[i + k] * 0.12 + (255 - p[i + k]) * 0.88;
    }
    x.putImageData(d, 0, 0);
    e.dark = c;
  }
  return e.dark;
}

/** Draw a sprite centred on (x, y), `w` wide (height keeps the aspect), optionally rotated. */
export function drawSprite(ctx: CanvasRenderingContext2D, name: string, x: number, y: number, w: number, rotation = 0, dark?: boolean) {
  const im = sprite(name, dark);
  if (!im) return false;
  const e = entry(name);
  const h = (w * e.img.naturalHeight) / e.img.naturalWidth;
  if (rotation) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.drawImage(im, -w / 2, -h / 2, w, h);
    ctx.restore();
  } else {
    ctx.drawImage(im, x - w / 2, y - h / 2, w, h);
  }
  return true;
}

/** Draw a sprite stretched into a box (for blocks, branches and other things that change size). */
export function drawSpriteRect(ctx: CanvasRenderingContext2D, name: string, x: number, y: number, w: number, h: number, dark?: boolean) {
  const im = sprite(name, dark);
  if (!im) return false;
  ctx.drawImage(im, x, y, w, h);
  return true;
}
