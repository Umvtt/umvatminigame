import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { tx } from "../../lib/i18n";
import { markPlayed } from "../../lib/progress";
import { play } from "../../lib/sound";
import { clamp, drawSpriteRect, Fx, ink, label, loadSprites, readBest, saveBest, theme, useCanvas, useLoop, type Theme } from "../_kit";

loadSprites(["car-a", "car-b", "car-c"]);

export const BEST_KEY = "parallel-park:best";
const CL = 74, CW = 34; // car length / width, px
const GAPS = [1.75, 1.55, 1.4]; // gap length per level, in car lengths

type Box = { x: number; y: number; a: number; l: number; w: number };
const corners = (b: Box) => {
  const c = Math.cos(b.a), s = Math.sin(b.a), hl = b.l / 2, hw = b.w / 2;
  return [[hl, hw], [hl, -hw], [-hl, -hw], [-hl, hw]].map(([u, v]) => ({ x: b.x + u * c - v * s, y: b.y + u * s + v * c }));
};
/** Separating-axis test for two rectangles. */
function overlap(A: Box, B: Box) {
  const pa = corners(A), pb = corners(B);
  for (const ps of [pa, pb]) for (let i = 0; i < 4; i++) {
    const p = ps[i], q = ps[(i + 1) % 4];
    const nx = -(q.y - p.y), ny = q.x - p.x;
    const proj = (pts: typeof pa) => pts.map((r) => r.x * nx + r.y * ny);
    const a = proj(pa), b = proj(pb);
    if (Math.max(...a) < Math.min(...b) || Math.max(...b) < Math.min(...a)) return false;
  }
  return true;
}

type Input = { gas: number; steer: number };

function Street({ level, onParked }: { level: number; onParked: (score: number, bumps: number) => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const accent = () => T.current?.accent ?? "#888";
  const car = useRef({ x: 0, y: 0, a: 0, v: 0, steer: 0, ready: false });
  const input = useRef<Input>({ gas: 0, steer: 0 });
  const keys = useRef(new Set<string>());
  const bumps = useRef(0);
  const flips = useRef(0);
  const lastDir = useRef(0);
  const still = useRef(0);
  const [msg, setMsg] = useState(() => tx("Reverse into the gap between the two cars.", "İki arabanın arasındaki boşluğa geri geri gir."));
  const done = useRef(false);

  useEffect(() => {
    T.current = theme(wrap.current);
    fx.el = canvas.current;
    const dn = (e: KeyboardEvent) => { if (e.key.startsWith("Arrow") || "wasd".includes(e.key)) { keys.current.add(e.key); e.preventDefault(); } };
    const up = (e: KeyboardEvent) => keys.current.delete(e.key);
    window.addEventListener("keydown", dn); window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", dn); window.removeEventListener("keyup", up); };
  }, [wrap]);

  const layout = () => {
    const curb = size.h * 0.3, gap = CL * GAPS[level];
    const gx = size.w * 0.45;
    return {
      curb,
      gap: { x0: gx - gap / 2, x1: gx + gap / 2 },
      parked: [{ x: gx - gap / 2 - CL / 2 - 4, y: curb + CW / 2 + 4, a: 0, l: CL, w: CW }, { x: gx + gap / 2 + CL / 2 + 4, y: curb + CW / 2 + 4, a: 0, l: CL, w: CW }] as Box[],
    };
  };

  useLoop(
    (dt) => {
      fx.update(dt);
      if (!size.w || done.current) return;
      const L = layout(), c = car.current;
      if (!c.ready) { Object.assign(c, { x: L.gap.x1 + CL * 1.3, y: L.curb + CW * 2.2, a: 0, v: 0, steer: 0, ready: true }); }
      const k = keys.current;
      const gas = (k.has("ArrowUp") || k.has("w") ? 1 : 0) - (k.has("ArrowDown") || k.has("s") ? 1 : 0) || input.current.gas;
      const steer = (k.has("ArrowRight") || k.has("d") ? 1 : 0) - (k.has("ArrowLeft") || k.has("a") ? 1 : 0) || input.current.steer;
      c.steer += (steer * 0.6 - c.steer) * Math.min(1, dt * 5);
      c.v += (gas * 70 - c.v) * Math.min(1, dt * 3);
      if (Math.abs(c.v) > 8) { const dir = Math.sign(c.v); if (lastDir.current && dir !== lastDir.current) flips.current++; lastDir.current = dir; }
      const nx = c.x + Math.cos(c.a) * c.v * dt, ny = c.y + Math.sin(c.a) * c.v * dt;
      const na = c.a + (c.v / (CL * 0.85)) * Math.tan(c.steer) * dt;
      const me: Box = { x: nx, y: ny, a: na, l: CL, w: CW };
      const hitCar = L.parked.some((b) => overlap(me, b));
      const hitCurb = corners(me).some((p) => p.y < L.curb);
      if (hitCar || hitCurb) {
        if (Math.abs(c.v) > 6) { bumps.current++; play("thud"); fx.shake(0.7); setMsg(hitCurb ? tx("Bump! That was the curb.", "Tak! Kaldırıma çarptın.") : tx("Bump! Careful with the other cars.", "Tak! Diğer arabalara dikkat.")); }
        c.v = -c.v * 0.2;
      } else { c.x = nx; c.y = ny; c.a = na; }
      // parked: fully inside the gap, close to the curb and straight, and stopped
      const inside = corners({ x: c.x, y: c.y, a: c.a, l: CL, w: CW }).every((p) => p.x > L.gap.x0 && p.x < L.gap.x1 && p.y > L.curb && p.y < L.curb + CW + 22);
      still.current = inside && Math.abs(c.v) < 3 ? still.current + dt : 0;
      if (still.current > 0.8) {
        done.current = true;
        const ang = Math.abs(Math.atan2(Math.sin(c.a), Math.cos(c.a))) * 57.3;
        const dist = Math.max(0, c.y - CW / 2 - L.curb);
        const sc = Math.max(0, Math.round(100 - bumps.current * 20 - flips.current * 4 - dist * 1.2 - ang * 2));
        play("success");
        fx.burst(c.x, c.y, accent(), 22, 170); fx.text(c.x, c.y - 40, `${sc}`, accent(), 20);
        setMsg(tx(`Parked! ${sc} points.`, `Park ettin! ${sc} puan.`));
        window.setTimeout(() => onParked(sc, bumps.current), 1100);
      }
    },
    () => {
      const g = ctx(), t = T.current;
      if (!g || !t || !size.w) return;
      const L = layout(), c = car.current;
      g.clearRect(0, 0, size.w, size.h);
      g.fillStyle = t.dark ? "#26292f" : "#dcdcd8"; g.fillRect(0, L.curb, size.w, size.h - L.curb);
      ink(g, t, () => g.rect(-4, 0, size.w + 8, L.curb), t.dark ? "#1a1c20" : "#eeebe3", 2);
      g.setLineDash([16, 12]); g.strokeStyle = t.muted; g.lineWidth = 2; g.beginPath(); g.moveTo(0, L.curb + CW * 3.4); g.lineTo(size.w, L.curb + CW * 3.4); g.stroke(); g.setLineDash([]);
      g.setLineDash([5, 5]); g.strokeStyle = t.accent; g.lineWidth = 1.6; g.strokeRect(L.gap.x0, L.curb + 2, L.gap.x1 - L.gap.x0, CW + 20); g.setLineDash([]);
      const drawCar = (b: Box, fill: string, mine = false) => {
        g.save(); g.translate(b.x, b.y); g.rotate(b.a);
        if (drawSpriteRect(g, mine ? "car-a" : fill === t.surface ? "car-b" : "car-c", -b.l * 0.57, -b.w * 0.9, b.l * 1.14, b.w * 1.8)) { g.restore(); return; }
        ink(g, t, () => g.roundRect(-b.l / 2, -b.w / 2, b.l, b.w, 9), fill, 1.8);
        ink(g, t, () => g.roundRect(b.l * 0.08, -b.w / 2 + 4, b.l * 0.22, b.w - 8, 3), t.fg, 1);
        ink(g, t, () => g.roundRect(-b.l * 0.38, -b.w / 2 + 5, b.l * 0.14, b.w - 10, 3), t.fg, 1);
        if (mine) { g.fillStyle = "#fff6c8"; g.fillRect(b.l / 2 - 4, -b.w / 2 + 3, 3, 6); g.fillRect(b.l / 2 - 4, b.w / 2 - 9, 3, 6); }
        g.restore();
      };
      L.parked.forEach((b) => drawCar(b, t.surface));
      drawCar({ x: c.x, y: c.y, a: c.a, l: CL, w: CW }, t.accent, true);
      label(g, `${tx("bumps", "çarpma")} ${bumps.current}`, size.w - 16, size.h - 16, t.muted, 12, "right");
      if (T.current) fx.end(g, T.current);
    },
  );

  const hold = (gas: number, steer: number) => ({
    onPointerDown: (e: React.PointerEvent) => { e.preventDefault(); (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); input.current = { gas: gas || input.current.gas, steer: steer || input.current.steer }; },
    onPointerUp: () => { input.current = { gas: gas ? 0 : input.current.gas, steer: steer ? 0 : input.current.steer }; },
    onPointerCancel: () => { input.current = { gas: 0, steer: 0 }; },
  });

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Gap", "Boşluk")} <b>{level + 1}</b> / {GAPS.length}</span><span>{clamp(Math.round(GAPS[level] * 100), 0, 999)}% {tx("of a car", "araba boyu")}</span></div>
      <div className="kit-stage" ref={wrap}><canvas ref={canvas} /></div>
      <div className="kit-row park-pad">
        <button type="button" className="button button-ghost" {...hold(0, -1)} aria-label={tx("Steer left", "Sola kır")}>↶</button>
        <button type="button" className="button button-ghost" {...hold(1, 0)}>{tx("Forward", "İleri")}</button>
        <button type="button" className="button button-ghost" {...hold(-1, 0)}>{tx("Reverse", "Geri")}</button>
        <button type="button" className="button button-ghost" {...hold(0, 1)} aria-label={tx("Steer right", "Sağa kır")}>↷</button>
      </div>
      <p className="kit-note game-note mono" aria-live="polite">{msg} {tx("Arrow keys work too. Stop inside the dashed box to park.", "Ok tuşları da olur. Park etmek için kesikli kutunun içinde dur.")}</p>
    </div>
  );
}

export default function ParallelPark() {
  const [level, setLevel] = useState(0);
  const [scores, setScores] = useState<number[]>([]);
  const [bumps, setBumps] = useState(0);
  const [end, setEnd] = useState<{ total: number; nb: boolean } | null>(null);
  if (end) {
    return (
      <Result
        slug="parallel-park"
        eyebrow={end.nb ? tx("Three gaps · new best", "Üç boşluk · yeni rekor") : tx("Three gaps", "Üç boşluk")}
        title={end.total >= 240 ? tx("Valet material.", "Vale olabilirsin.") : end.total >= 150 ? tx("Nicely parked.", "Güzel park.") : tx("Parked. Eventually.", "Park edildi. Sonunda.")}
        stat={{ value: `${end.total}`, label: tx(`points · ${bumps} bumps`, `puan · ${bumps} çarpma`) }}
        onReplay={() => { setEnd(null); setLevel(0); setScores([]); setBumps(0); }}
        share={tx(`Doodad · Parallel Park: ${end.total} points over three gaps.`, `Doodad · Park Et: üç boşlukta ${end.total} puan.`)}
      >
        <p className="lede">{tx(`Per gap: ${scores.join(", ")}. Your best is ${readBest(BEST_KEY)}. Points come off for bumps, changes of direction, and parking crooked or far from the curb.`, `Boşluk boşluk: ${scores.join(", ")}. Rekorun ${readBest(BEST_KEY)}. Çarpma, yön değiştirme, eğri ya da kaldırımdan uzak park etmek puan götürür.`)}</p>
      </Result>
    );
  }
  return (
    <Street
      key={level}
      level={level}
      onParked={(sc, b) => {
        const all = [...scores, sc];
        setScores(all); setBumps(bumps + b);
        if (level + 1 < GAPS.length) { setLevel(level + 1); return; }
        const total = all.reduce((a, c) => a + c, 0);
        const nb = saveBest(BEST_KEY, total);
        markPlayed("parallel-park");
        play(nb ? "chord" : "reveal");
        setEnd({ total, nb });
      }}
    />
  );
}
