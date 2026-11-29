/**
 * Pen-sketch rendering for every game canvas.
 *
 * `sketchify(ctx)` patches one 2D context so that whatever a game draws comes out like the
 * pen drawings: lines wobble a little and get a second, lighter pass; filled shapes get
 * wobbly edges, diagonal pen hatching (denser on darker colours) and an ink outline.
 * Text and images (the sprites, which are already drawn by hand) are left as they are.
 *
 * Paths are recorded as the game builds them (and still passed through, so clip() and
 * friends behave), then redrawn as wobbly Path2Ds on fill/stroke. The wobble depends on a
 * shape's size, not its position, so moving things keep their shape instead of shimmering.
 */

const P = CanvasRenderingContext2D.prototype;
const TAU = Math.PI * 2;
type Sub = { pts: number[]; closed: boolean };
type State = {
  subs: Sub[];
  cur: Sub | null;
  dark: boolean;
  ink: string;
  pattern: CanvasPattern | null;
  patternKey: string;
  pending: null | (() => void);
  off: number;
};
const states = new WeakMap<CanvasRenderingContext2D, State>();

/** Smooth, repeatable noise in about [-1, 1]. */
const noise = (t: number, s: number) => Math.sin(t + s * 1.7) * 0.6 + Math.sin(t * 2.3 + s * 3.1) * 0.3 + Math.sin(t * 5.1 + s * 0.7) * 0.1;

function parseColor(c: unknown): [number, number, number, number] | null {
  if (typeof c !== "string") return null;
  if (c[0] === "#") {
    const h = c.length === 4 ? c.slice(1).split("").map((x) => x + x).join("") : c.slice(1, 7);
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 1];
  }
  const m = c.match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
  return [p[0], p[1], p[2], p[3] ?? 1];
}
const lum = ([r, g, b]: number[]) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

/** A tile of hand-drawn diagonal hatching (lines vary in weight and break here and there). */
function makePattern(ctx: CanvasRenderingContext2D, color: string) {
  const T = 96, gap = 6;
  const c = document.createElement("canvas");
  c.width = c.height = T;
  const g = c.getContext("2d")!;
  g.strokeStyle = color;
  g.lineCap = "round";
  for (let k = -T; k < T; k += gap) {
    const seed = ((k % T) + T) % T;
    g.lineWidth = 0.7 + ((seed * 7) % 5) / 10;
    g.globalAlpha = 0.65 + ((seed * 13) % 7) / 20;
    // the line x = y + k, broken once at a point that repeats with the tile
    const cut = (seed * 37) % T, len = 6 + ((seed * 11) % 10);
    g.beginPath();
    for (const [a, b] of [[0, cut], [cut + len, T]]) {
      if (b <= a) continue;
      g.moveTo(a + k, a); g.lineTo(b + k, b);
      g.moveTo(a + k + T, a); g.lineTo(b + k + T, b);
    }
    g.stroke();
  }
  return ctx.createPattern(c, "repeat");
}

function flattenArc(sub: Sub, cx: number, cy: number, rx: number, ry: number, rot: number, a0: number, a1: number, ccw: boolean) {
  let d = a1 - a0;
  if (!ccw) { if (d >= TAU) d = TAU; else { d %= TAU; if (d < 0) d += TAU; } }
  else { if (-d >= TAU) d = -TAU; else { d %= TAU; if (d > 0) d -= TAU; } }
  const n = Math.max(6, Math.min(96, Math.ceil((Math.abs(d) * Math.max(rx, ry)) / 5)));
  const cr = Math.cos(rot), sr = Math.sin(rot);
  for (let i = 0; i <= n; i++) {
    const a = a0 + (d * i) / n, x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    sub.pts.push(cx + x * cr - y * sr, cy + x * sr + y * cr);
  }
}

/** Wobbly copy of the recorded subpaths. `amp` and `step` are in user units. */
function wobble(subs: Sub[], amp: number, step: number, seed: number, close: boolean) {
  const path = new Path2D();
  subs.forEach((s, si) => {
    const p = s.pts;
    if (p.length < 4) return;
    // resample along the length
    const out: number[] = [];
    let carry = 0;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const x0 = p[i], y0 = p[i + 1], x1 = p[i + 2], y1 = p[i + 3];
      const L = Math.hypot(x1 - x0, y1 - y0);
      if (!L) continue;
      const nx = -(y1 - y0) / L, ny = (x1 - x0) / L;
      for (let d = carry; d < L; d += step) {
        const t = (out.length / 3) * 0.55, o = amp * noise(t, seed + si * 3.3);
        out.push(x0 + ((x1 - x0) * d) / L + nx * o, y0 + ((y1 - y0) * d) / L + ny * o, 0);
      }
      carry = (((carry - L) % step) + step) % step;
    }
    const lx = p[p.length - 2], ly = p[p.length - 1];
    out.push(lx, ly, 0);
    if (out.length < 6) { path.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) path.lineTo(p[i], p[i + 1]); return; }
    path.moveTo(out[0], out[1]);
    for (let i = 3; i + 3 < out.length; i += 3) path.quadraticCurveTo(out[i], out[i + 1], (out[i] + out[i + 3]) / 2, (out[i + 1] + out[i + 4]) / 2);
    path.lineTo(out[out.length - 3], out[out.length - 2]);
    if (close && s.closed) path.closePath();
  });
  return path;
}

function info(subs: Sub[]) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, n = 0, len = 0;
  for (const s of subs) {
    const p = s.pts;
    for (let i = 0; i < p.length; i += 2) {
      const x = p[i], y = p[i + 1];
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (i) len += Math.hypot(x - p[i - 2], y - p[i - 1]);
    }
    n += p.length;
  }
  // size-based seed: the same shape wobbles the same way wherever it is
  const seed = ((n * 7 + Math.round((x1 - x0) / 6) * 13 + Math.round((y1 - y0) / 6) * 29) % 997) / 9.7;
  return { x0, y0, x1, y1, len, seed };
}

export function sketchify(ctx: CanvasRenderingContext2D | null, opts: { dark?: boolean; ink?: string } = {}) {
  if (!ctx) return ctx;
  const old = states.get(ctx);
  if (old) { if (opts.ink) old.ink = opts.ink; if (opts.dark !== undefined) old.dark = opts.dark; return ctx; }
  const st: State = {
    subs: [], cur: null, pending: null, off: 0, pattern: null, patternKey: "",
    dark: opts.dark ?? !window.matchMedia("(prefers-color-scheme: light)").matches,
    ink: opts.ink ?? "#151515",
  };
  states.set(ctx, st);
  const c = ctx as CanvasRenderingContext2D & Record<string, unknown>;
  const flush = () => { const f = st.pending; st.pending = null; f?.(); };
  const newSub = (x: number, y: number) => { st.cur = { pts: [x, y], closed: false }; st.subs.push(st.cur); };
  const scale = () => { const m = P.getTransform.call(ctx); const dpr = ctx.canvas.width / Math.max(1, ctx.canvas.clientWidth || ctx.canvas.width); return Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) / dpr || 1; };
  const devBox = (b: { x0: number; y0: number; x1: number; y1: number }) => {
    const m = P.getTransform.call(ctx);
    let a = Infinity, bb = Infinity, cc = -Infinity, d = -Infinity;
    for (const [x, y] of [[b.x0, b.y0], [b.x1, b.y0], [b.x0, b.y1], [b.x1, b.y1]]) {
      const X = m.a * x + m.c * y + m.e, Y = m.b * x + m.d * y + m.f;
      a = Math.min(a, X); bb = Math.min(bb, Y); cc = Math.max(cc, X); d = Math.max(d, Y);
    }
    const dpr = ctx.canvas.width / Math.max(1, ctx.canvas.clientWidth || ctx.canvas.width);
    return { w: (cc - a) / dpr, h: (d - bb) / dpr, cover: ((cc - a) * (d - bb)) / (ctx.canvas.width * ctx.canvas.height) };
  };
  const pattern = () => {
    const color = st.dark ? "#000000" : st.ink;
    if (!st.pattern || st.patternKey !== color) { st.pattern = makePattern(ctx, color); st.patternKey = color; }
    return st.pattern;
  };

  // ---- path recording (passed through to the real path too)
  c.beginPath = () => { flush(); st.subs = []; st.cur = null; P.beginPath.call(ctx); };
  c.moveTo = (x: number, y: number) => { newSub(x, y); P.moveTo.call(ctx, x, y); };
  c.lineTo = (x: number, y: number) => { if (!st.cur) newSub(x, y); else st.cur.pts.push(x, y); P.lineTo.call(ctx, x, y); };
  c.closePath = () => {
    if (st.cur && st.cur.pts.length >= 4) { st.cur.pts.push(st.cur.pts[0], st.cur.pts[1]); st.cur.closed = true; const [x, y] = st.cur.pts; st.cur = null; newSub(x, y); }
    P.closePath.call(ctx);
  };
  c.rect = (x: number, y: number, w: number, h: number) => {
    st.subs.push({ pts: [x, y, x + w, y, x + w, y + h, x, y + h, x, y], closed: true }); newSub(x, y);
    P.rect.call(ctx, x, y, w, h);
  };
  c.roundRect = (x: number, y: number, w: number, h: number, r?: number | DOMPointInit | (number | DOMPointInit)[]) => {
    P.roundRect.call(ctx, x, y, w, h, r as number);
    if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }
    const r0 = Array.isArray(r) ? r[0] : r;
    let rad = typeof r0 === "number" ? r0 : (r0?.x ?? 0);
    rad = Math.max(0, Math.min(rad, w / 2, h / 2));
    const s: Sub = { pts: [], closed: true };
    if (!rad) s.pts.push(x, y, x + w, y, x + w, y + h, x, y + h, x, y);
    else {
      flattenArc(s, x + w - rad, y + rad, rad, rad, 0, -Math.PI / 2, 0, false);
      flattenArc(s, x + w - rad, y + h - rad, rad, rad, 0, 0, Math.PI / 2, false);
      flattenArc(s, x + rad, y + h - rad, rad, rad, 0, Math.PI / 2, Math.PI, false);
      flattenArc(s, x + rad, y + rad, rad, rad, 0, Math.PI, Math.PI * 1.5, false);
      s.pts.push(s.pts[0], s.pts[1]);
    }
    st.subs.push(s); newSub(x, y);
  };
  const arcLike = (cx: number, cy: number, rx: number, ry: number, rot: number, a0: number, a1: number, ccw: boolean) => {
    const sub: Sub = { pts: [], closed: false };
    flattenArc(sub, cx, cy, Math.abs(rx), Math.abs(ry), rot, a0, a1, ccw);
    if (st.cur && st.cur.pts.length >= 2) st.cur.pts.push(...sub.pts);
    else { st.cur = sub; st.subs.push(sub); }
  };
  c.arc = (x: number, y: number, r: number, a0: number, a1: number, ccw = false) => { arcLike(x, y, r, r, 0, a0, a1, ccw); P.arc.call(ctx, x, y, r, a0, a1, ccw); };
  c.ellipse = (x: number, y: number, rx: number, ry: number, rot: number, a0: number, a1: number, ccw = false) => { arcLike(x, y, rx, ry, rot, a0, a1, ccw); P.ellipse.call(ctx, x, y, rx, ry, rot, a0, a1, ccw); };
  c.arcTo = (x1: number, y1: number, x2: number, y2: number, r: number) => { if (!st.cur) newSub(x1, y1); else st.cur.pts.push(x1, y1); P.arcTo.call(ctx, x1, y1, x2, y2, r); };
  c.quadraticCurveTo = (qx: number, qy: number, x: number, y: number) => {
    if (!st.cur) newSub(qx, qy);
    const p = st.cur!.pts, x0 = p[p.length - 2], y0 = p[p.length - 1];
    for (let i = 1; i <= 12; i++) { const t = i / 12, u = 1 - t; p.push(u * u * x0 + 2 * u * t * qx + t * t * x, u * u * y0 + 2 * u * t * qy + t * t * y); }
    P.quadraticCurveTo.call(ctx, qx, qy, x, y);
  };
  c.bezierCurveTo = (ax: number, ay: number, bx: number, by: number, x: number, y: number) => {
    if (!st.cur) newSub(ax, ay);
    const p = st.cur!.pts, x0 = p[p.length - 2], y0 = p[p.length - 1];
    for (let i = 1; i <= 16; i++) { const t = i / 16, u = 1 - t; p.push(u * u * u * x0 + 3 * u * u * t * ax + 3 * u * t * t * bx + t * t * t * x, u * u * u * y0 + 3 * u * u * t * ay + 3 * u * t * t * by + t * t * t * y); }
    P.bezierCurveTo.call(ctx, ax, ay, bx, by, x, y);
  };

  // ---- drawing
  const sketchStroke = (subs: Sub[]) => {
    const k = scale(), b = info(subs), px = b.len * k;
    const lw = ctx.lineWidth;
    if (px < 10) { const p = new Path2D(); subs.forEach((s) => { if (s.pts.length < 4) return; p.moveTo(s.pts[0], s.pts[1]); for (let i = 2; i < s.pts.length; i += 2) p.lineTo(s.pts[i], s.pts[i + 1]); }); P.stroke.call(ctx, p); return; }
    const amp = Math.min(1.3, 0.3 + px / 120) / k, step = 7 / k;
    P.stroke.call(ctx, wobble(subs, amp, step, b.seed, true));
    if (px > 24 && lw * k < 6) {
      const a = ctx.globalAlpha;
      ctx.globalAlpha = a * 0.45; ctx.lineWidth = Math.max(0.6 / k, lw * 0.55);
      P.stroke.call(ctx, wobble(subs, amp * 1.4, step, b.seed + 5.1, true));
      ctx.globalAlpha = a; ctx.lineWidth = lw;
    }
  };

  const sketchFill = (subs: Sub[], rule?: CanvasFillRule) => {
    const b = info(subs);
    if (!isFinite(b.x0)) return;
    const k = scale(), dev = devBox(b), bg = dev.cover > 0.85, tiny = Math.min(dev.w, dev.h) < 7;
    const shape = bg || tiny ? (() => { const p = new Path2D(); subs.forEach((s) => { if (s.pts.length < 4) return; p.moveTo(s.pts[0], s.pts[1]); for (let i = 2; i < s.pts.length; i += 2) p.lineTo(s.pts[i], s.pts[i + 1]); p.closePath(); }); return p; })()
      : wobble(subs, Math.min(1.1, 0.3 + Math.min(dev.w, dev.h) / 60) / k, 8 / k, b.seed, false);
    const col = parseColor(ctx.fillStyle);
    if (col && !st.dark && !tiny && ctx.globalCompositeOperation === "source-over") {
      const f = ctx.fillStyle, m = (v: number) => Math.round(v + (250 - v) * 0.22);
      ctx.fillStyle = `rgba(${m(col[0])}, ${m(col[1])}, ${m(col[2])}, ${col[3]})`;
      P.fill.call(ctx, shape, rule);
      ctx.fillStyle = f;
    } else P.fill.call(ctx, shape, rule);
    if (tiny) return;
    const plain = col && ctx.globalCompositeOperation === "source-over" && col[3] * ctx.globalAlpha > 0.5;
    if (!plain) return;
    // pen shading like the pictures: hatching on the shadow side (lower right), cross-hatching in the corner
    const L = lum(col);
    let ha = st.dark ? Math.min(0.35, Math.max(0.12, L * 0.4)) : Math.min(0.55, (1 - L) * 0.6 + 0.18);
    if (bg) ha *= 0.5;
    const pat = pattern();
    if (pat && Math.min(dev.w, dev.h) > 22) {
      const w = b.x1 - b.x0, h = b.y1 - b.y0, inv = P.getTransform.call(ctx).inverse();
      const corner = (t: number) => wobble([{ pts: [b.x1 + 4, b.y0 + h * (t - 1), b.x1 + 4, b.y1 + 4, b.x0 + w * (t - 1), b.y1 + 4], closed: true }], 3 / k, 10 / k, b.seed + t, false);
      for (const [t, flip] of [[bg ? 1.55 : 1.18, false], [bg ? 1.82 : 1.62, true]] as const) {
        ctx.save();
        P.clip.call(ctx, shape, rule);
        P.clip.call(ctx, corner(t));
        pat.setTransform(flip ? inv.multiply(new DOMMatrix([-1, 0, 0, 1, 0, 0])) : inv);
        ctx.globalAlpha *= ha;
        ctx.fillStyle = pat;
        P.fillRect.call(ctx, b.x0 - 4, b.y0 - 4, w + 8, h + 8);
        ctx.restore();
      }
    }
    if (bg) return;
    // an ink outline, unless the game outlines the shape itself straight after
    const m = P.getTransform.call(ctx), alpha = ctx.globalAlpha, copy = subs.map((s) => ({ pts: s.pts.slice(), closed: true }));
    st.pending = () => {
      ctx.save();
      P.setTransform.call(ctx, m);
      ctx.globalAlpha = alpha * 0.85; ctx.strokeStyle = st.dark ? "#d8d8d8" : st.ink; ctx.lineWidth = 1.6 / k; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.setLineDash([]);
      for (const s of copy) if (s.pts.length >= 4 && (s.pts[0] !== s.pts[s.pts.length - 2] || s.pts[1] !== s.pts[s.pts.length - 1])) s.pts.push(s.pts[0], s.pts[1]);
      sketchStroke(copy);
      ctx.restore();
    };
    queueMicrotask(flush);
  };

  c.fill = (a?: Path2D | CanvasFillRule, b?: CanvasFillRule) => {
    flush();
    if (a instanceof Path2D) return P.fill.call(ctx, a, b);
    sketchFill(st.subs, a);
  };
  c.stroke = (a?: Path2D) => {
    if (a instanceof Path2D) { flush(); return P.stroke.call(ctx, a); }
    st.pending = null; // the game outlines what it just filled: use its line instead of ours
    sketchStroke(st.subs);
  };
  c.fillRect = (x: number, y: number, w: number, h: number) => { flush(); sketchFill([{ pts: [x, y, x + w, y, x + w, y + h, x, y + h, x, y], closed: true }]); };
  c.strokeRect = (x: number, y: number, w: number, h: number) => { flush(); sketchStroke([{ pts: [x, y, x + w, y, x + w, y + h, x, y + h, x, y], closed: true }]); };
  for (const name of ["save", "restore", "drawImage", "fillText", "strokeText", "clearRect", "setTransform", "resetTransform", "translate", "rotate", "scale", "transform", "clip"] as const) {
    const orig = P[name] as (...a: unknown[]) => unknown;
    c[name] = (...args: unknown[]) => { if (st.pending) flush(); return orig.apply(ctx, args); };
  }
  return ctx;
}
