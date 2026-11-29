/** Colours from the page (so canvas games follow light/dark and the game's accent). */
export type Theme = { fg: string; muted: string; faint: string; line: string; surface: string; bg: string; accent: string; soft: string; dark: boolean };

export function theme(el: Element | null): Theme {
  const cs = el ? getComputedStyle(el) : null;
  const v = (n: string, f: string) => (cs?.getPropertyValue(n).trim() || f);
  const dark = !window.matchMedia("(prefers-color-scheme: light)").matches;
  return {
    fg: v("--fg", dark ? "#ececec" : "#151515"),
    muted: v("--muted", "#8a8a8a"),
    faint: v("--faint", "#5a5a5a"),
    line: v("--line-2", dark ? "#2a2a2a" : "#d9d9d4"),
    surface: v("--surface", dark ? "#141414" : "#fbfbf9"),
    bg: v("--bg", dark ? "#0b0b0c" : "#f4f4f2"),
    accent: v("--game", "#5b8def"),
    soft: v("--game-soft", "rgba(91,141,239,.15)"),
    dark,
  };
}

/**
 * Pen-style drawing: a filled shape with a slightly uneven ink outline, like the pictures.
 * `path` builds the shape on ctx (beginPath is done for you).
 */
export function ink(ctx: CanvasRenderingContext2D, t: Theme, path: () => void, fill: string | null = t.surface, width = 1.8) {
  ctx.beginPath();
  path();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  ctx.lineWidth = width;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = t.fg;
  ctx.stroke();
}

/** Diagonal hatching inside the current shape (call right after ink with the same path). */
export function hatch(ctx: CanvasRenderingContext2D, t: Theme, path: () => void, x: number, y: number, w: number, h: number, gap = 6) {
  ctx.save();
  ctx.beginPath();
  path();
  ctx.clip();
  ctx.strokeStyle = t.fg;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let k = -h; k < w + h; k += gap) { ctx.moveTo(x + k, y + h); ctx.lineTo(x + k + h, y); }
  ctx.stroke();
  ctx.restore();
}

export const rr = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  ctx.roundRect(x, y, w, h, r);
};

export const circle = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  ctx.moveTo(x + r, y);
  ctx.arc(x, y, r, 0, Math.PI * 2);
};

export function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string, size = 12, align: CanvasTextAlign = "center", weight = 500) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px 'JetBrains Mono', monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
}

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Colour a pen drawing in place: multiplies a colour over an ellipse (white paper takes the colour, ink stays dark). */
export function tint(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, alpha = 0.85) {
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
