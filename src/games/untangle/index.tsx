import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { formatSeconds } from "../../lib/format";
import { tx } from "../../lib/i18n";
import { markPlayed } from "../../lib/progress";
import { play } from "../../lib/sound";
import { circle, Fx, ink, readBest, saveBest, theme, useCanvas, useLoop, useOnStart, usePointer, type Theme } from "../_kit";

export const BEST_KEY = "untangle:best";
const LEVELS = [4, 5, 6, 7]; // number of lines used to build each puzzle

type Graph = { pts: { x: number; y: number }[]; edges: [number, number][] };

/** A graph that can always be untangled: the crossing points of n random lines, joined along each line. */
function makeGraph(n: number): Graph {
  const lines = Array.from({ length: n }, () => {
    const a = Math.random() * Math.PI;
    return { px: Math.random(), py: Math.random(), dx: Math.cos(a), dy: Math.sin(a) };
  });
  const pts: { x: number; y: number }[] = [];
  const onLine: { i: number; t: number }[][] = lines.map(() => []);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const A = lines[i], B = lines[j];
    const den = A.dx * B.dy - A.dy * B.dx;
    if (Math.abs(den) < 1e-6) continue;
    const t = ((B.px - A.px) * B.dy - (B.py - A.py) * B.dx) / den;
    const u = ((B.px - A.px) * A.dy - (B.py - A.py) * A.dx) / den;
    const k = pts.length;
    pts.push({ x: 0, y: 0 });
    onLine[i].push({ i: k, t });
    onLine[j].push({ i: k, t: u });
  }
  const edges: [number, number][] = [];
  for (const l of onLine) {
    l.sort((a, b) => a.t - b.t);
    for (let k = 1; k < l.length; k++) edges.push([l[k - 1].i, l[k].i]);
  }
  return { pts, edges };
}

const cross = (a: { x: number; y: number }, b: { x: number; y: number }, c: { x: number; y: number }, d: { x: number; y: number }) => {
  const o = (p: typeof a, q: typeof a, r: typeof a) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
};

function Board({ level, onSolved }: { level: number; onSolved: (moves: number) => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const ptr = usePointer(wrap);
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const accent = () => T.current?.accent ?? "#888";
  const g = useRef<Graph | null>(null);
  const drag = useRef(-1);
  const [moves, setMoves] = useState(0);
  const [crossings, setCrossings] = useState(0);
  const done = useRef(false);

  useEffect(() => { T.current = theme(wrap.current); fx.el = canvas.current; }, [wrap]);

  const bad = () => {
    const G = g.current!;
    const hit = new Set<number>();
    G.edges.forEach(([a, b], i) => G.edges.forEach(([c, d], j) => {
      if (j <= i || a === c || a === d || b === c || b === d) return;
      if (cross(G.pts[a], G.pts[b], G.pts[c], G.pts[d])) { hit.add(i); hit.add(j); }
    }));
    return hit;
  };

  useLoop(
    (dt) => {
      fx.update(dt);
      if (!size.w) return;
      if (!g.current) {
        const G = makeGraph(LEVELS[level]);
        const order = G.pts.map((_, i) => i).sort(() => Math.random() - 0.5);
        const r = Math.min(size.w, size.h) * 0.4;
        order.forEach((k, i) => { G.pts[k] = { x: size.w / 2 + Math.cos((i / order.length) * Math.PI * 2) * r, y: size.h / 2 + Math.sin((i / order.length) * Math.PI * 2) * r }; });
        g.current = G;
        setCrossings(bad().size);
      }
      const p = ptr.current, G = g.current;
      if (p.pressed) {
        p.pressed = false;
        drag.current = G.pts.findIndex((q) => Math.hypot(q.x - p.x, q.y - p.y) < 20);
        if (drag.current >= 0) play("tap");
      }
      if (drag.current >= 0 && p.down) {
        G.pts[drag.current] = { x: Math.max(12, Math.min(size.w - 12, p.x)), y: Math.max(12, Math.min(size.h - 12, p.y)) };
      }
      if (p.released) {
        p.released = false;
        if (drag.current >= 0) {
          drag.current = -1;
          setMoves((m) => m + 1);
          const n = bad().size;
          setCrossings(n);
          if (n === 0 && !done.current) { done.current = true; play("success"); G.pts.forEach((q) => fx.burst(q.x, q.y, accent(), 6, 110)); window.setTimeout(() => onSolved(moves + 1), 800); }
        }
      }
    },
    () => {
      const c = ctx(), t = T.current, G = g.current;
      if (!c || !t || !G) return;
      c.clearRect(0, 0, size.w, size.h);
      const hit = bad();
      G.edges.forEach(([a, b], i) => {
        c.strokeStyle = hit.has(i) ? t.accent : t.fg;
        c.lineWidth = hit.has(i) ? 2.6 : 1.8;
        c.beginPath(); c.moveTo(G.pts[a].x, G.pts[a].y); c.lineTo(G.pts[b].x, G.pts[b].y); c.stroke();
      });
      G.pts.forEach((q, i) => ink(c, t, () => circle(c, q.x, q.y, i === drag.current ? 12 : 10), done.current ? t.soft : t.surface, 2));
      if (T.current) fx.end(c, T.current);
    },
  );

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Knot", "Düğüm")} <b>{level + 1}</b> / {LEVELS.length}</span><span>{crossings ? tx(`${crossings} lines still cross`, `${crossings} çizgi hâlâ kesişiyor`) : tx("Untangled!", "Çözüldü!")}</span></div>
      <div className="kit-stage" ref={wrap}><canvas ref={canvas} /></div>
      <p className="kit-note game-note mono">{tx("Drag the dots until no lines cross. Crossing lines are highlighted.", "Hiçbir çizgi kesişmeyene kadar noktaları sürükle. Kesişen çizgiler renkli görünür.")}</p>
    </div>
  );
}

export default function Untangle() {
  const [level, setLevel] = useState(0);
  const [start, setStart] = useState(() => performance.now());
  const [moves, setMoves] = useState(0);
  useOnStart(() => setStart(performance.now()));
  const [end, setEnd] = useState<{ time: number; moves: number; nb: boolean } | null>(null);
  if (end) {
    return (
      <Result
        slug="untangle"
        eyebrow={end.nb ? tx("Four knots · new best", "Dört düğüm · yeni rekor") : tx("Four knots", "Dört düğüm")}
        title={end.time < 120 ? tx("Nimble fingers.", "Çevik parmaklar.") : tx("All untangled.", "Hepsi çözüldü.")}
        stat={{ value: formatSeconds(end.time), label: tx(`${end.moves} moves`, `${end.moves} hamle`) }}
        onReplay={() => { setEnd(null); setLevel(0); setMoves(0); setStart(performance.now()); }}
        share={tx(`Doodad · Untangle: four knots in ${formatSeconds(end.time)}.`, `Doodad · Düğüm: dört düğüm ${formatSeconds(end.time)} içinde.`)}
      >
        <p className="lede">{tx(`Your best time is ${formatSeconds(readBest(BEST_KEY) ?? end.time)}. Each knot is built so it can always be undone.`, `En iyi süren ${formatSeconds(readBest(BEST_KEY) ?? end.time)}. Her düğüm her zaman çözülebilecek şekilde kuruluyor.`)}</p>
      </Result>
    );
  }
  return (
    <Board
      key={level}
      level={level}
      onSolved={(m) => {
        const all = moves + m;
        setMoves(all);
        if (level + 1 < LEVELS.length) { setLevel(level + 1); return; }
        const time = (performance.now() - start) / 1000;
        const nb = saveBest(BEST_KEY, +time.toFixed(1), false);
        markPlayed("untangle");
        play(nb ? "chord" : "reveal");
        setEnd({ time, moves: all, nb });
      }}
    />
  );
}
