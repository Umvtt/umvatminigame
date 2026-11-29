import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { formatSeconds } from "../../lib/format";
import { tx } from "../../lib/i18n";
import { play } from "../../lib/sound";
import { circle, drawSprite, Fx, ink, label, loadSprites, theme, useCanvas, useLoop, useOnStart, usePointer, useRun, type Theme } from "../_kit";

loadSprites(["marble"]);
export const BEST_KEY = "marble-maze:best";

type Lv = { start: [number, number]; goal: [number, number]; walls: [number, number, number, number][]; traps: [number, number][] };
// fractions of the board
const LEVELS: Lv[] = [
  { start: [0.1, 0.15], goal: [0.88, 0.85], walls: [[0, 0.33, 0.7, 0.04], [0.3, 0.66, 0.7, 0.04]], traps: [[0.85, 0.2], [0.15, 0.85]] },
  { start: [0.1, 0.12], goal: [0.9, 0.12], walls: [[0.25, 0, 0.04, 0.75], [0.5, 0.25, 0.04, 0.75], [0.75, 0, 0.04, 0.75]], traps: [[0.38, 0.5], [0.63, 0.45], [0.38, 0.92]] },
  { start: [0.5, 0.5], goal: [0.08, 0.08], walls: [[0.2, 0.2, 0.6, 0.04], [0.2, 0.2, 0.04, 0.45], [0.76, 0.2, 0.04, 0.6], [0.2, 0.76, 0.6, 0.04]], traps: [[0.5, 0.33], [0.32, 0.6], [0.65, 0.62], [0.9, 0.5], [0.5, 0.9]] },
];
const R = 11, HOLE = 15;

/** Tilt the board towards your pointer (or with the arrow keys) and roll the marble into the goal. */
function Board({ level, onDone }: { level: number; onDone: (penalty: number) => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const ptr = usePointer(wrap);
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const L = LEVELS[level];
  const m = useRef({ x: 0, y: 0, vx: 0, vy: 0, ready: false, done: false, falls: 0, tx: 0, ty: 0 });
  const keys = useRef({ l: 0, r: 0, u: 0, d: 0 });
  const [falls, setFalls] = useState(0);

  useEffect(() => {
    T.current = theme(wrap.current); fx.el = canvas.current;
    const set = (v: number) => (e: KeyboardEvent) => {
      const k = { ArrowLeft: "l", ArrowRight: "r", ArrowUp: "u", ArrowDown: "d" }[e.key] as keyof typeof keys.current | undefined;
      if (k) { keys.current[k] = v; e.preventDefault(); }
    };
    const a = set(1), b = set(0);
    window.addEventListener("keydown", a); window.addEventListener("keyup", b);
    return () => { window.removeEventListener("keydown", a); window.removeEventListener("keyup", b); };
  }, [wrap]);

  const px = (f: [number, number]) => ({ x: f[0] * size.w, y: f[1] * size.h });
  const reset = () => { const s = px(L.start); Object.assign(m.current, { x: s.x, y: s.y, vx: 0, vy: 0 }); };

  useLoop(
    (dt) => {
      fx.update(dt);
      const s = m.current;
      if (!size.w || s.done) return;
      if (!s.ready) { reset(); s.ready = true; }
      // tilt: from the pointer's offset to the board's centre, or the keys
      const p = ptr.current, k = keys.current;
      let tx_ = (k.r - k.l) * 0.8, ty_ = (k.d - k.u) * 0.8;
      if (p.inside && !(tx_ || ty_)) { tx_ = Math.max(-1, Math.min(1, (p.x - size.w / 2) / (size.w * 0.35))); ty_ = Math.max(-1, Math.min(1, (p.y - size.h / 2) / (size.h * 0.35))); }
      s.tx += (tx_ - s.tx) * Math.min(1, dt * 6); s.ty += (ty_ - s.ty) * Math.min(1, dt * 6);
      s.vx += (s.tx * 520 - s.vx * 0.9) * dt; s.vy += (s.ty * 520 - s.vy * 0.9) * dt;
      // move, bouncing off walls and edges
      const walls = L.walls.map(([x, y, w, h]) => ({ x: x * size.w, y: y * size.h, w: w * size.w, h: h * size.h }));
      for (const axis of ["x", "y"] as const) {
        const v = axis === "x" ? s.vx : s.vy;
        s[axis] += v * dt;
        const lim = axis === "x" ? size.w : size.h;
        if (s[axis] < R) { s[axis] = R; if (axis === "x") s.vx = -s.vx * 0.4; else s.vy = -s.vy * 0.4; }
        if (s[axis] > lim - R) { s[axis] = lim - R; if (axis === "x") s.vx = -s.vx * 0.4; else s.vy = -s.vy * 0.4; }
        for (const w of walls) {
          if (s.x + R > w.x && s.x - R < w.x + w.w && s.y + R > w.y && s.y - R < w.y + w.h) {
            if (axis === "x") { s.x = v > 0 ? w.x - R : w.x + w.w + R; s.vx = -s.vx * 0.4; }
            else { s.y = v > 0 ? w.y - R : w.y + w.h + R; s.vy = -s.vy * 0.4; }
          }
        }
      }
      for (const tr of L.traps) {
        const q = px(tr);
        if (Math.hypot(q.x - s.x, q.y - s.y) < HOLE) { s.falls++; setFalls(s.falls); play("thud"); fx.shake(0.6); fx.burst(q.x, q.y, "#3a3f48", 10, 100); reset(); }
      }
      const g = px(L.goal);
      if (Math.hypot(g.x - s.x, g.y - s.y) < HOLE) { s.done = true; play("success"); fx.burst(g.x, g.y, T.current?.accent ?? "#888", 24, 180); window.setTimeout(() => onDone(s.falls * 3), 800); }
    },
    () => {
      const c = ctx(), t = T.current, s = m.current;
      if (!c || !t || !size.w) return;
      c.clearRect(0, 0, size.w, size.h);
      c.fillStyle = t.dark ? "#2a2018" : "#f1e2c4"; c.fillRect(0, 0, size.w, size.h);
      for (const [x, y, w, h] of L.walls) ink(c, t, () => c.roundRect(x * size.w, y * size.h, w * size.w, h * size.h, 4), "#b07a45", 1.6);
      for (const tr of L.traps) { const q = px(tr); ink(c, t, () => circle(c, q.x, q.y, HOLE), "#1b1e24", 1.6); }
      const g = px(L.goal);
      ink(c, t, () => circle(c, g.x, g.y, HOLE + 3), t.accent, 2); ink(c, t, () => circle(c, g.x, g.y, HOLE - 3), "#1b1e24", 1.2);
      label(c, tx("goal", "hedef"), g.x, g.y + 28, t.fg, 11);
      if (!drawSprite(c, "marble", s.x, s.y, R * 2.6)) ink(c, t, () => circle(c, s.x, s.y, R), "#5aa6e8");
      // a little tilt indicator
      c.strokeStyle = t.accent; c.lineWidth = 2; c.beginPath(); c.moveTo(size.w - 40, 40); c.lineTo(size.w - 40 + s.tx * 24, 40 + s.ty * 24); c.stroke();
      ink(c, t, () => circle(c, size.w - 40, 40, 26), null, 1.2);
      fx.end(c, t);
    },
  );

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Box", "Kutu")} <b>{level + 1}</b> / {LEVELS.length}</span><span>{tx(`Falls ${falls}`, `Düşme ${falls}`)}</span></div>
      <div className="kit-stage" ref={wrap}><canvas ref={canvas} /></div>
      <p className="kit-note game-note mono">{tx("Point where you want the marble to roll: the box tilts towards your pointer. Arrow keys work too. Avoid the dark holes (+3s each).", "Bilyenin yuvarlanmasını istediğin yeri göster: kutu imlecine doğru eğilir. Ok tuşları da olur. Koyu deliklerden kaçın (her biri +3 sn).")}</p>
    </div>
  );
}

export default function MarbleMaze() {
  const run = useRun("marble-maze", BEST_KEY, false);
  const [level, setLevel] = useState(0);
  const [start, setStart] = useState(() => performance.now());
  const [pen, setPen] = useState(0);
  useOnStart(() => setStart(performance.now()));
  if (run.end) {
    return (
      <Result
        slug="marble-maze"
        eyebrow={run.end.newBest ? tx("Three boxes · new best", "Üç kutu · yeni rekor") : tx("Three boxes", "Üç kutu")}
        title={run.end.score < 40 ? tx("Steady hands.", "Sağlam eller.") : tx("Rolled home.", "Yuvarlandı, vardı.")}
        stat={{ value: formatSeconds(run.end.score), label: tx("total time", "toplam süre") }}
        onReplay={() => { setLevel(0); setPen(0); setStart(performance.now()); run.replay(); }}
        share={tx(`Doodad · Marble Maze: three boxes in ${formatSeconds(run.end.score)}.`, `Doodad · Labirent Kutusu: üç kutu ${formatSeconds(run.end.score)} içinde.`)}
      >
        <p className="lede">{tx(`Your best is ${formatSeconds(run.end.best)}.`, `Rekorun ${formatSeconds(run.end.best)}.`)}</p>
      </Result>
    );
  }
  return (
    <Board
      key={`${run.key}-${level}`}
      level={level}
      onDone={(p) => {
        const all = pen + p;
        if (level + 1 < LEVELS.length) { setPen(all); setLevel(level + 1); return; }
        run.finish(+((performance.now() - start) / 1000 + all).toFixed(1));
      }}
    />
  );
}
