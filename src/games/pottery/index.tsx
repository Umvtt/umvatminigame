import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { tx } from "../../lib/i18n";
import { play } from "../../lib/sound";
import { Fx, label, theme, useCanvas, useLoop, usePointer, useRun, type Theme } from "../_kit";

export const BEST_KEY = "pottery:best";
const ROWS = 14, TIME = 25, VASES = 3;

/** Target shapes: radius (0–1) at each height, bottom to top. */
function target(n: number): number[] {
  const shapes = [
    (h: number) => 0.55 + 0.35 * Math.sin(h * Math.PI) - 0.15 * h,
    (h: number) => 0.4 + 0.45 * Math.sin(h * Math.PI * 0.9 + 0.3) * (1 - h * 0.4) + (h > 0.85 ? 0.2 : 0),
    (h: number) => 0.35 + 0.3 * Math.abs(Math.sin(h * Math.PI * 1.6)) + 0.15 * (1 - h),
  ];
  return Array.from({ length: ROWS }, (_, i) => Math.max(0.15, Math.min(0.95, shapes[n](i / (ROWS - 1)))));
}

/** Clay spins on the wheel. Press and drag on it: the clay at that height moves to your finger. Match the dashed outline. */
function Wheel({ vase, onDone }: { vase: number; onDone: (pct: number) => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const ptr = usePointer(wrap);
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const goal = useRef(target(vase));
  const r = useRef(Array.from({ length: ROWS }, () => 0.6));
  const clock = useRef(0), spin = useRef(0), done = useRef(false);
  const [left, setLeft] = useState(TIME);
  const [match, setMatch] = useState(0);

  useEffect(() => { T.current = theme(wrap.current); fx.el = canvas.current; }, [wrap]);
  const score = () => Math.max(0, Math.round(100 - (r.current.reduce((s, v, i) => s + Math.abs(v - goal.current[i]), 0) / ROWS) * 260));
  const geo = () => ({ cx: size.w / 2, bottom: size.h - 50, h: size.h - 110, R: Math.min(size.w * 0.32, 220) });

  useLoop(
    (dt) => {
      fx.update(dt);
      if (!size.w || done.current) return;
      clock.current += dt; spin.current += dt * 9;
      const p = ptr.current, g = geo();
      if (p.down) {
        const row = Math.round(((g.bottom - p.y) / g.h) * (ROWS - 1));
        const want = Math.max(0.12, Math.min(1, Math.abs(p.x - g.cx) / g.R));
        for (let k = -2; k <= 2; k++) {
          const i = row + k;
          if (i < 0 || i >= ROWS) continue;
          const w = [0.25, 0.6, 1, 0.6, 0.25][k + 2];
          r.current[i] += (want - r.current[i]) * Math.min(1, dt * 5 * w);
        }
        if (Math.random() < dt * 20) fx.burst(p.x, p.y, "#c4653d", 1, 60, 200);
      }
      setMatch(score());
      const l = Math.max(0, TIME - clock.current);
      setLeft(l);
      if (l <= 0) { done.current = true; const sc = score(); play(sc > 80 ? "success" : "blip"); fx.text(g.cx, g.bottom - g.h - 10, `${sc}%`, T.current?.accent ?? "#888", 26); window.setTimeout(() => onDone(sc), 1300); }
    },
    () => {
      const c = ctx(), t = T.current;
      if (!c || !t || !size.w) return;
      c.clearRect(0, 0, size.w, size.h);
      const g = geo();
      const y = (i: number) => g.bottom - (i / (ROWS - 1)) * g.h;
      // wheel
      c.fillStyle = t.dark ? "#3a3f48" : "#bdb6a8"; c.beginPath(); c.ellipse(g.cx, g.bottom + 18, g.R * 1.1, 16, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = t.fg; c.lineWidth = 1.6; c.stroke();
      // clay body
      c.beginPath();
      for (let i = 0; i < ROWS; i++) { const x = g.cx - r.current[i] * g.R; i ? c.lineTo(x, y(i)) : c.moveTo(x, y(i)); }
      for (let i = ROWS - 1; i >= 0; i--) c.lineTo(g.cx + r.current[i] * g.R, y(i));
      c.closePath();
      c.fillStyle = "#c4653d"; c.fill(); c.lineWidth = 2; c.strokeStyle = t.fg; c.stroke();
      // spinning throwing marks
      c.save(); c.clip(); c.strokeStyle = "rgba(0,0,0,0.18)"; c.lineWidth = 1.2;
      for (let k = 0; k < 6; k++) { const ph = (spin.current + k * 1.05) % (Math.PI * 2); const xo = Math.cos(ph); c.beginPath(); for (let i = 0; i < ROWS; i++) { const x = g.cx + xo * r.current[i] * g.R; i ? c.lineTo(x, y(i)) : c.moveTo(x, y(i)); } c.stroke(); }
      c.restore();
      // target outline
      c.setLineDash([6, 6]); c.strokeStyle = t.accent; c.lineWidth = 2.2;
      for (const side of [-1, 1]) { c.beginPath(); goal.current.forEach((v, i) => { const x = g.cx + side * v * g.R; i ? c.lineTo(x, y(i)) : c.moveTo(x, y(i)); }); c.stroke(); }
      c.setLineDash([]);
      label(c, `${Math.ceil(left)}${tx("s", " sn")}`, size.w - 16, 22, t.fg, 16, "right");
      fx.end(c, t);
    },
  );

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Vase", "Vazo")} <b>{vase + 1}</b> / {VASES}</span><span>{tx("Match", "Eşleşme")} <b>{match}%</b></span></div>
      <div className="kit-stage" ref={wrap}><canvas ref={canvas} /></div>
      <p className="kit-note game-note mono">{tx("Press and drag on the spinning clay: at that height, the wall moves to your finger. Shape it to the dashed outline before time runs out.", "Dönen kile bas ve sürükle: o yükseklikte duvar parmağına gelir. Süre bitmeden kesikli çizgiye benzet.")}</p>
    </div>
  );
}

export default function Pottery() {
  const run = useRun<number[]>("pottery", BEST_KEY);
  const [vase, setVase] = useState(0);
  const [scores, setScores] = useState<number[]>([]);
  if (run.end) {
    return (
      <Result
        slug="pottery"
        eyebrow={run.end.newBest ? tx("Three vases · new best", "Üç vazo · yeni rekor") : tx("Three vases", "Üç vazo")}
        title={run.end.score >= 85 ? tx("A master potter.", "Usta bir çömlekçi.") : run.end.score >= 65 ? tx("Good, steady hands.", "İyi, sağlam eller.") : tx("Wobbly, but yours.", "Yamuk ama senin.")}
        stat={{ value: `${run.end.score}%`, label: tx("average match", "ortalama eşleşme") }}
        onReplay={() => { setVase(0); setScores([]); run.replay(); }}
        share={tx(`Doodad · Pottery: ${run.end.score}% average match.`, `Doodad · Çömlek: ortalama %${run.end.score} eşleşme.`)}
      >
        <p className="lede">{tx(`Vases: ${run.end.extra?.map((s) => `${s}%`).join(", ")}. Your best is ${run.end.best}%.`, `Vazolar: ${run.end.extra?.map((s) => `%${s}`).join(", ")}. Rekorun %${run.end.best}.`)}</p>
      </Result>
    );
  }
  return <Wheel key={`${run.key}-${vase}`} vase={vase} onDone={(pct) => { const all = [...scores, pct]; if (vase + 1 < VASES) { setScores(all); setVase(vase + 1); } else run.finish(Math.round(all.reduce((a, b) => a + b, 0) / all.length), all); }} />;
}
