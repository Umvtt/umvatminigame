import { useEffect, useMemo, useRef, useState } from "react";
import Result from "../../components/Result";
import { formatSeconds } from "../../lib/format";
import { tx } from "../../lib/i18n";
import { markPlayed } from "../../lib/progress";
import { sparkle } from "../../lib/celebrate";
import { play } from "../../lib/sound";
import { hatch, ink, readBest, saveBest, theme, useCanvas, useLoop, useOnStart, type Theme } from "../_kit";

export const BEST_KEY = "shadow-match:best";
type V = [number, number, number];

// small asymmetric cube shapes (x, y up, z towards you), all inside -1..1
const SHAPES: V[][] = [
  [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]],
  [[-1, 0, 0], [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 0, 1]],
  [[0, -1, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0], [0, -1, 1]],
  [[-1, -1, 0], [0, -1, 0], [0, 0, 0], [0, 0, 1], [1, 0, 1]],
  [[0, 0, -1], [0, 0, 0], [0, 0, 1], [1, 0, 1], [0, 1, -1]],
  [[-1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 1, 1], [0, -1, 0]],
  [[0, 0, 0], [1, 0, 0], [1, 0, 1], [1, 1, 1], [-1, 0, 0], [-1, -1, 0]],
  [[-1, -1, -1], [0, -1, -1], [0, 0, -1], [0, 0, 0], [0, 1, 0], [1, 1, 0]],
];
const PUZZLES = SHAPES.length;

const rotY = (v: V): V => [v[2], v[1], -v[0]];
const rotX = (v: V): V => [v[0], -v[2], v[1]];
const rotZ = (v: V): V => [-v[1], v[0], v[2]];
const shadowOf = (s: V[]) => new Set(s.map((v) => `${v[0]},${v[1]}`));
const same = (a: Set<string>, b: Set<string>) => a.size === b.size && [...a].every((k) => b.has(k));

function scramble(shape: V[]): { start: V[]; target: Set<string> } {
  const ops = [rotX, rotY, rotZ];
  let t = shape;
  for (let i = 0; i < 4; i++) t = t.map(ops[Math.floor(Math.random() * 3)]);
  const target = shadowOf(t);
  let s = shape;
  for (let k = 0; k < 20 && same(shadowOf(s), target); k++) s = s.map(ops[k % 3]);
  return { start: s, target };
}

function Puzzle({ index, onSolved }: { index: number; onSolved: (moves: number) => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const T = useRef<Theme | null>(null);
  const init = useMemo(() => scramble(SHAPES[index]), [index]);
  const [shape, setShape] = useState<V[]>(init.start);
  const [moves, setMoves] = useState(0);
  const [solved, setSolved] = useState(false);
  const spin = useRef(0);

  useEffect(() => { T.current = theme(wrap.current); }, [wrap]);

  const turn = (f: (v: V) => V) => {
    if (solved) return;
    const next = shape.map(f);
    setShape(next);
    setMoves(moves + 1);
    spin.current = 1;
    play("tick");
    if (same(shadowOf(next), init.target)) {
      setSolved(true);
      sparkle(wrap.current);
      play("success");
      window.setTimeout(() => onSolved(moves + 1), 900);
    }
  };

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const f = { ArrowLeft: rotY, ArrowRight: (v: V) => rotY(rotY(rotY(v))), ArrowUp: rotX, ArrowDown: (v: V) => rotX(rotX(rotX(v))), q: rotZ, e: (v: V) => rotZ(rotZ(rotZ(v))) }[e.key];
      if (f) { e.preventDefault(); turn(f); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  useLoop(
    (dt) => { spin.current = Math.max(0, spin.current - dt * 5); },
    () => {
      const c = ctx(), t = T.current;
      if (!c || !t || !size.w) return;
      c.clearRect(0, 0, size.w, size.h);
      const half = size.w / 2;
      // the wall with the target outline and the current shadow
      const cell = Math.min(half, size.h) * 0.18;
      const wx = half + half / 2, wy = size.h / 2;
      ink(c, t, () => c.roundRect(wx - cell * 2.2, wy - cell * 2.2, cell * 4.4, cell * 4.4, 8), t.surface, 1.4);
      const cur = shadowOf(shape);
      for (const k of cur) {
        const [x, y] = k.split(",").map(Number);
        c.fillStyle = t.fg; c.globalAlpha = solved ? 0.9 : 0.55;
        c.fillRect(wx + (x - 0.5) * cell, wy - (y + 0.5) * cell, cell, cell);
      }
      c.globalAlpha = 1;
      c.setLineDash([5, 4]); c.strokeStyle = t.accent; c.lineWidth = 2.4;
      for (const k of init.target) {
        const [x, y] = k.split(",").map(Number);
        c.strokeRect(wx + (x - 0.5) * cell + 2, wy - (y + 0.5) * cell + 2, cell - 4, cell - 4);
      }
      c.setLineDash([]);
      // the object, isometric
      const s = Math.min(half, size.h) * 0.16;
      const ox = half / 2, oy = size.h / 2 + s * 0.4;
      const P = (x: number, y: number, z: number): [number, number] => [ox + (x - z) * s * 0.87, oy - y * s + (x + z) * s * 0.5];
      const sorted = [...shape].sort((a, b) => a[0] + a[2] - a[1] * 0.01 - (b[0] + b[2] - b[1] * 0.01) || a[1] - b[1]);
      for (const [x, y, z] of sorted) {
        const top = () => { const q = [P(x - 0.5, y + 0.5, z - 0.5), P(x + 0.5, y + 0.5, z - 0.5), P(x + 0.5, y + 0.5, z + 0.5), P(x - 0.5, y + 0.5, z + 0.5)]; c.moveTo(...q[0]); q.slice(1).forEach((p) => c.lineTo(...p)); c.closePath(); };
        const right = () => { const q = [P(x + 0.5, y + 0.5, z - 0.5), P(x + 0.5, y + 0.5, z + 0.5), P(x + 0.5, y - 0.5, z + 0.5), P(x + 0.5, y - 0.5, z - 0.5)]; c.moveTo(...q[0]); q.slice(1).forEach((p) => c.lineTo(...p)); c.closePath(); };
        const front = () => { const q = [P(x - 0.5, y + 0.5, z + 0.5), P(x + 0.5, y + 0.5, z + 0.5), P(x + 0.5, y - 0.5, z + 0.5), P(x - 0.5, y - 0.5, z + 0.5)]; c.moveTo(...q[0]); q.slice(1).forEach((p) => c.lineTo(...p)); c.closePath(); };
        ink(c, t, top, t.surface, 1.5);
        ink(c, t, front, t.soft, 1.5);
        ink(c, t, right, t.surface, 1.5);
        hatch(c, t, right, ox - 3 * s, oy - 3 * s, 6 * s, 6 * s, 5);
      }
      // the light: it shines from your side, through the object onto the wall
      c.strokeStyle = t.muted; c.lineWidth = 1; c.setLineDash([2, 6]);
      c.beginPath(); c.moveTo(ox + s * 2.2, oy - s * 0.3); c.lineTo(wx - cell * 2.4, wy); c.stroke(); c.setLineDash([]);
    },
  );

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Puzzle", "Bulmaca")} <b>{index + 1}</b> / {PUZZLES}</span><span>{tx(`Turns ${moves}`, `Dönüş ${moves}`)}</span></div>
      <div className="kit-stage" ref={wrap}><canvas ref={canvas} /></div>
      <div className="kit-row shadow-pad">
        <button type="button" className="button button-ghost" onClick={() => turn(rotY)}>⟲ {tx("Turn left", "Sola çevir")}</button>
        <button type="button" className="button button-ghost" onClick={() => turn((v) => rotY(rotY(rotY(v))))}>{tx("Turn right", "Sağa çevir")} ⟳</button>
        <button type="button" className="button button-ghost" onClick={() => turn(rotX)}>↑ {tx("Tip back", "Geriye yatır")}</button>
        <button type="button" className="button button-ghost" onClick={() => turn((v) => rotX(rotX(rotX(v))))}>↓ {tx("Tip forward", "Öne yatır")}</button>
        <button type="button" className="button button-ghost" onClick={() => turn(rotZ)}>↺ {tx("Roll", "Yuvarla")}</button>
      </div>
      <p className="kit-note game-note mono" aria-live="polite">{solved ? tx("Match!", "Eşleşti!") : tx("Turn the object until its shadow fills the dashed outline exactly. Arrow keys and Q/E work too.", "Nesneyi gölgesi kesikli çizgiyi tam dolduracak şekilde çevir. Ok tuşları ve Q/E de olur.")}</p>
    </div>
  );
}

export default function ShadowMatch() {
  const [index, setIndex] = useState(0);
  const [start, setStart] = useState(() => performance.now());
  const [turns, setTurns] = useState(0);
  useOnStart(() => setStart(performance.now()));
  const [end, setEnd] = useState<{ time: number; turns: number; nb: boolean } | null>(null);
  if (end) {
    return (
      <Result
        slug="shadow-match"
        eyebrow={end.nb ? tx("All eight · new best", "Sekizi de · yeni rekor") : tx("All eight", "Sekizi de")}
        title={end.time < 90 ? tx("You think in 3D.", "Üç boyutlu düşünüyorsun.") : tx("Every shadow matched.", "Her gölge eşleşti.")}
        stat={{ value: formatSeconds(end.time), label: tx(`${end.turns} turns`, `${end.turns} dönüş`) }}
        onReplay={() => { setEnd(null); setIndex(0); setTurns(0); setStart(performance.now()); }}
        share={tx(`Doodad · Shadow Match: 8 shadows in ${formatSeconds(end.time)}.`, `Doodad · Gölge Oyunu: 8 gölge ${formatSeconds(end.time)} içinde.`)}
      >
        <p className="lede">{tx(`Your best time is ${formatSeconds(readBest(BEST_KEY) ?? end.time)}.`, `En iyi süren ${formatSeconds(readBest(BEST_KEY) ?? end.time)}.`)}</p>
      </Result>
    );
  }
  return (
    <Puzzle
      key={index}
      index={index}
      onSolved={(m) => {
        const all = turns + m;
        setTurns(all);
        if (index + 1 < PUZZLES) { setIndex(index + 1); return; }
        const time = (performance.now() - start) / 1000;
        const nb = saveBest(BEST_KEY, +time.toFixed(1), false);
        markPlayed("shadow-match");
        play(nb ? "chord" : "reveal");
        setEnd({ time, turns: all, nb });
      }}
    />
  );
}
