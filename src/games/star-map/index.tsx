import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { tx } from "../../lib/i18n";
import { play } from "../../lib/sound";
import { circle, Fx, label, rand, theme, useCanvas, useLoop, usePointer, useRun, type Theme } from "../_kit";

export const BEST_KEY = "star-map:best";
const ROUNDS = 5;

type Star = { x: number; y: number; real: boolean };
type Sky = { stars: Star[]; edges: [number, number][] };

function makeSky(round: number, w: number, h: number): Sky {
  const n = 4 + round;
  const stars: Star[] = [];
  while (stars.length < n + 2 + round) {
    const s = { x: rand(0.1, 0.9) * w, y: rand(0.12, 0.88) * h, real: stars.length < n };
    if (stars.every((o) => Math.hypot(o.x - s.x, o.y - s.y) > 60)) stars.push(s);
  }
  // a chain through the real stars (nearest neighbour), plus one extra link
  const edges: [number, number][] = [];
  const left = new Set(Array.from({ length: n }, (_, i) => i).slice(1));
  let cur = 0;
  while (left.size) {
    let best = -1, bd = 1e9;
    for (const j of left) { const d = Math.hypot(stars[j].x - stars[cur].x, stars[j].y - stars[cur].y); if (d < bd) { bd = d; best = j; } }
    edges.push([cur, best]); left.delete(best); cur = best;
  }
  if (n > 4) edges.push([0, Math.floor(n / 2)]);
  return { stars, edges };
}
const same = (a: [number, number], b: [number, number]) => (a[0] === b[0] && a[1] === b[1]) || (a[0] === b[1] && a[1] === b[0]);

/** Study the constellation; when its lines fade, draw them back from memory by clicking pairs of stars. */
function Night({ round, onDone }: { round: number; onDone: (pts: number) => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const ptr = usePointer(wrap);
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const sky = useRef<Sky | null>(null);
  const mine = useRef<[number, number][]>([]);
  const from = useRef<number | null>(null);
  const clock = useRef(0);
  const [phase, setPhase] = useState<"study" | "draw" | "check">("study");
  const [count, setCount] = useState(0);
  const study = 3.5 + round * 0.5;

  useEffect(() => { T.current = theme(wrap.current); fx.el = canvas.current; }, [wrap]);
  const check = () => {
    const S = sky.current!;
    const right = mine.current.filter((e) => S.edges.some((f) => same(e, f))).length;
    const wrong = mine.current.length - right;
    const pts = Math.max(0, right * 10 - wrong * 5);
    setPhase("check"); play(right === S.edges.length && !wrong ? "success" : "blip");
    if (right === S.edges.length && !wrong) fx.burst(size.w / 2, size.h / 2, "#f2c230", 30, 220, 0);
    fx.text(size.w / 2, 40, tx(`${right}/${S.edges.length} right${wrong ? `, ${wrong} wrong` : ""}: +${pts}`, `${right}/${S.edges.length} doğru${wrong ? `, ${wrong} yanlış` : ""}: +${pts}`), T.current?.accent ?? "#888", 18);
    window.setTimeout(() => onDone(pts), 2000);
  };

  useLoop(
    (dt) => {
      fx.update(dt);
      if (!size.w) return;
      if (!sky.current) sky.current = makeSky(round, size.w, size.h);
      clock.current += dt;
      if (phase === "study" && clock.current > study) setPhase("draw");
      const p = ptr.current;
      if (p.pressed && phase === "draw") {
        p.pressed = false;
        const S = sky.current;
        const hit = S.stars.findIndex((s) => Math.hypot(s.x - p.x, s.y - p.y) < 22);
        if (hit < 0) { from.current = null; return; }
        if (from.current === null) { from.current = hit; play("tick"); }
        else if (from.current !== hit) {
          const e: [number, number] = [from.current, hit];
          const i = mine.current.findIndex((m) => same(m, e));
          if (i >= 0) mine.current.splice(i, 1); else mine.current.push(e);
          setCount(mine.current.length); play("tap"); from.current = hit;
        } else from.current = null;
      }
    },
    () => {
      const c = ctx(), t = T.current, S = sky.current;
      if (!c || !t || !S) return;
      c.fillStyle = t.dark ? "#0d1020" : "#1d2340"; c.fillRect(0, 0, size.w, size.h);
      const lines = (es: [number, number][], color: string, w: number, dash: number[] = []) => {
        c.strokeStyle = color; c.lineWidth = w; c.setLineDash(dash); c.beginPath();
        for (const [a, b] of es) { c.moveTo(S.stars[a].x, S.stars[a].y); c.lineTo(S.stars[b].x, S.stars[b].y); }
        c.stroke(); c.setLineDash([]);
      };
      if (phase === "study") { c.globalAlpha = Math.min(1, (study - clock.current) / 1); lines(S.edges, "#cfd8ff", 2); c.globalAlpha = 1; }
      if (phase !== "study") lines(mine.current, "#f2c230", 2.4);
      if (phase === "check") lines(S.edges.filter((e) => !mine.current.some((m) => same(m, e))), "#9fd8b8", 2, [5, 5]);
      S.stars.forEach((s, i) => {
        if (phase === "study" && !s.real) return;
        c.fillStyle = i === from.current ? "#f2c230" : "#fff3c4";
        c.beginPath(); circle(c, s.x, s.y, i === from.current ? 7 : 5); c.fill();
        c.globalAlpha = 0.25; c.beginPath(); circle(c, s.x, s.y, 12); c.fill(); c.globalAlpha = 1;
      });
      if (phase === "study") label(c, `${tx("Remember it", "Aklında tut")} · ${Math.max(0, Math.ceil(study - clock.current))}`, size.w / 2, 26, "#cfd8ff", 13);
      fx.end(c, t);
    },
  );

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Constellation", "Takımyıldız")} <b>{round + 1}</b> / {ROUNDS}</span><span>{phase === "draw" ? tx(`${count} lines drawn`, `${count} çizgi`) : ""}</span></div>
      <div className="kit-stage" ref={wrap}><canvas ref={canvas} /></div>
      <div className="kit-row"><button type="button" className="button" onClick={check} disabled={phase !== "draw" || !count}>{tx("Done", "Tamam")} <span className="arrow" aria-hidden>→</span></button></div>
      <p className="kit-note game-note mono">{phase === "study" ? tx("Memorise the lines. Extra stars will appear when they fade.", "Çizgileri ezberle. Silinince fazladan yıldızlar çıkacak.") : tx("Click a star, then another, to draw a line (click again to remove it). +10 per right line, −5 per wrong one.", "Çizgi çekmek için bir yıldıza, sonra diğerine tıkla (silmek için tekrar). Doğru çizgi +10, yanlış −5.")}</p>
    </div>
  );
}

export default function StarMap() {
  const run = useRun("star-map", BEST_KEY);
  const [round, setRound] = useState(0);
  const [pts, setPts] = useState(0);
  if (run.end) {
    return (
      <Result
        slug="star-map"
        eyebrow={run.end.newBest ? tx("Five skies · new best", "Beş gökyüzü · yeni rekor") : tx("Five skies", "Beş gökyüzü")}
        title={run.end.score >= 260 ? tx("A memory like the night sky.", "Gece göğü gibi bir hafıza.") : run.end.score >= 150 ? tx("A good stargazer.", "İyi bir yıldız gözlemcisi.") : tx("Lost among the stars.", "Yıldızlar arasında kayboldun.")}
        stat={{ value: String(run.end.score), label: tx("points", "puan") }}
        onReplay={() => { setRound(0); setPts(0); run.replay(); }}
        share={tx(`Doodad · Star Map: ${run.end.score} points.`, `Doodad · Takımyıldız: ${run.end.score} puan.`)}
      >
        <p className="lede">{tx(`Your best is ${run.end.best}. Each sky has one more star, and a few more decoys.`, `Rekorun ${run.end.best}. Her gökyüzünde bir yıldız ve birkaç sahte yıldız daha var.`)}</p>
      </Result>
    );
  }
  return <Night key={`${run.key}-${round}`} round={round} onDone={(p) => { const all = pts + p; if (round + 1 < ROUNDS) { setPts(all); setRound(round + 1); } else run.finish(all); }} />;
}
