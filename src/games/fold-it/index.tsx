import { useMemo, useState } from "react";
import Result from "../../components/Result";
import { sparkle, nudge } from "../../lib/celebrate";
import { formatSeconds } from "../../lib/format";
import { tx } from "../../lib/i18n";
import { play } from "../../lib/sound";
import { useOnStart, useRun } from "../_kit";

export const BEST_KEY = "fold-it:best";
const NEEDED = [1, 2, 2, 3, 3, 4]; // folds needed per level

type Paper = { x0: number; x1: number; y0: number; y1: number; dots: { x: number; y: number }[] };
type Fold = { axis: "x" | "y"; at: number };

/** Fold along a line: the shorter side flips over onto the longer one. */
function fold(p: Paper, f: Fold): Paper {
  const lo = f.axis === "x" ? p.x0 : p.y0, hi = f.axis === "x" ? p.x1 : p.y1;
  const flipLow = f.at - lo <= hi - f.at;
  const dots = p.dots.map((d) => {
    const v = f.axis === "x" ? d.x : d.y;
    const nv = flipLow ? (v < f.at ? 2 * f.at - v : v) : (v > f.at ? 2 * f.at - v : v);
    return f.axis === "x" ? { x: nv, y: d.y } : { x: d.x, y: nv };
  });
  const q = { ...p, dots };
  if (f.axis === "x") { if (flipLow) q.x0 = f.at; else q.x1 = f.at; } else { if (flipLow) q.y0 = f.at; else q.y1 = f.at; }
  return q;
}
const lines = (p: Paper): Fold[] => [
  ...Array.from({ length: p.x1 - p.x0 - 1 }, (_, i) => ({ axis: "x" as const, at: p.x0 + i + 1 })),
  ...Array.from({ length: p.y1 - p.y0 - 1 }, (_, i) => ({ axis: "y" as const, at: p.y0 + i + 1 })),
];
const solved = (p: Paper) => Math.abs(p.dots[0].x - p.dots[1].x) < 1e-6 && Math.abs(p.dots[0].y - p.dots[1].y) < 1e-6;
/** The fewest folds that bring the dots together (breadth-first, up to 5). */
function minFolds(p: Paper): number {
  const key = (q: Paper) => `${q.x0},${q.x1},${q.y0},${q.y1},${q.dots.map((d) => `${d.x},${d.y}`).join(";")}`;
  const seen = new Set([key(p)]);
  let frontier = [p];
  for (let d = 0; d <= 5; d++) {
    if (frontier.some(solved)) return d;
    const next: Paper[] = [];
    for (const q of frontier) for (const f of lines(q)) { const r = fold(q, f); const k = key(r); if (!seen.has(k)) { seen.add(k); next.push(r); } }
    frontier = next;
  }
  return 99;
}
function makeLevel(need: number): Paper {
  for (;;) {
    const w = 3 + Math.floor(Math.random() * 4), h = 3 + Math.floor(Math.random() * 3);
    const a = { x: Math.floor(Math.random() * w) + 0.5, y: Math.floor(Math.random() * h) + 0.5 };
    const b = { x: Math.floor(Math.random() * w) + 0.5, y: Math.floor(Math.random() * h) + 0.5 };
    if (a.x === b.x && a.y === b.y) continue;
    const p = { x0: 0, x1: w, y0: 0, y1: h, dots: [a, b] };
    if (minFolds(p) === need) return p;
  }
}

function Sheet({ level, onSolved }: { level: number; onSolved: () => void }) {
  const start = useMemo(() => makeLevel(NEEDED[level]), [level]);
  const [hist, setHist] = useState<Paper[]>([start]);
  const [hover, setHover] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const p = hist[hist.length - 1];
  const left = NEEDED[level] - (hist.length - 1);
  const S = 64, pad = 30;
  const W = start.x1 * S + pad * 2, H = start.y1 * S + pad * 2;
  const doFold = (f: Fold) => {
    if (done || left <= 0) return;
    const q = fold(p, f);
    setHist([...hist, q]);
    play("tick");
    if (solved(q)) { setDone(true); play("success"); window.setTimeout(() => sparkle(document.querySelector(".fold-svg")), 50); window.setTimeout(onSolved, 900); }
    else if (left - 1 <= 0) { play("thud"); window.setTimeout(() => nudge(document.querySelector(".fold-svg")), 50); }
  };
  const fl = lines(p);
  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Sheet", "Kâğıt")} <b>{level + 1}</b> / {NEEDED.length}</span><span>{tx(`Folds left ${Math.max(0, left)}`, `Kalan katlama ${Math.max(0, left)}`)}</span></div>
      <svg className="fold-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={tx("A sheet of paper with two dots", "İki noktalı bir kâğıt")}>
        <rect x={pad} y={pad} width={start.x1 * S} height={start.y1 * S} className="fold-ghost" />
        <rect x={pad + p.x0 * S} y={pad + p.y0 * S} width={(p.x1 - p.x0) * S} height={(p.y1 - p.y0) * S} className="fold-paper" />
        {Array.from({ length: start.x1 - 1 }, (_, i) => <line key={`gx${i}`} className="fold-grid" x1={pad + (i + 1) * S} x2={pad + (i + 1) * S} y1={pad + p.y0 * S} y2={pad + p.y1 * S} />)}
        {Array.from({ length: start.y1 - 1 }, (_, i) => <line key={`gy${i}`} className="fold-grid" y1={pad + (i + 1) * S} y2={pad + (i + 1) * S} x1={pad + p.x0 * S} x2={pad + p.x1 * S} />)}
        {fl.map((f, i) => {
          const pos = pad + f.at * S;
          const line = f.axis === "x" ? { x1: pos, x2: pos, y1: pad + p.y0 * S - 14, y2: pad + p.y1 * S + 14 } : { y1: pos, y2: pos, x1: pad + p.x0 * S - 14, x2: pad + p.x1 * S + 14 };
          return (
            <g key={`${f.axis}${f.at}`} className={`fold-line ${hover === i ? "is-hover" : ""}`} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)} onClick={() => doFold(f)} role="button" aria-label={tx(`Fold along line ${i + 1}`, `${i + 1}. çizgiden katla`)}>
              <line {...line} className="fold-hit" />
              <line {...line} className="fold-dash" />
            </g>
          );
        })}
        {p.dots.map((d, i) => <circle key={i} cx={pad + d.x * S} cy={pad + d.y * S} r={done ? 14 : 11} className={`fold-dot ${i ? "b" : "a"} ${done ? "is-done" : ""}`} />)}
      </svg>
      <div className="kit-row">
        <button type="button" className="button button-ghost" disabled={hist.length < 2 || done} onClick={() => setHist(hist.slice(0, -1))}>{tx("Unfold", "Aç")}</button>
        <button type="button" className="button button-ghost" disabled={hist.length < 2 || done} onClick={() => setHist([start])}>{tx("Start over", "Baştan")}</button>
      </div>
      <p className="kit-note game-note mono" aria-live="polite">{done ? tx("The dots meet!", "Noktalar buluştu!") : left <= 0 ? tx("Out of folds. Unfold and try another way.", "Katlama hakkın bitti. Aç ve başka bir yol dene.") : tx(`Click a dashed line to fold there: the smaller side flips over. Make the two dots land on each other in ${NEEDED[level]} fold${NEEDED[level] > 1 ? "s" : ""}.`, `Katlamak için kesikli çizgiye tıkla: küçük taraf üstüne kapanır. İki noktayı ${NEEDED[level]} katlamada üst üste getir.`)}</p>
    </div>
  );
}

export default function FoldIt() {
  const run = useRun("fold-it", BEST_KEY, false);
  const [level, setLevel] = useState(0);
  const [start, setStart] = useState(() => performance.now());
  useOnStart(() => setStart(performance.now()));
  if (run.end) {
    return (
      <Result
        slug="fold-it"
        eyebrow={run.end.newBest ? tx("Six sheets · new best", "Altı kâğıt · yeni rekor") : tx("Six sheets", "Altı kâğıt")}
        title={run.end.score < 120 ? tx("An origami mind.", "Origami kafası.") : tx("Neatly folded.", "Düzgünce katlandı.")}
        stat={{ value: formatSeconds(run.end.score), label: tx("total time", "toplam süre") }}
        onReplay={() => { setLevel(0); setStart(performance.now()); run.replay(); }}
        share={tx(`Doodad · Fold It: six sheets in ${formatSeconds(run.end.score)}.`, `Doodad · Katla: altı kâğıt ${formatSeconds(run.end.score)} içinde.`)}
      >
        <p className="lede">{tx(`Your best is ${formatSeconds(run.end.best)}. Every sheet is checked so it can be solved in exactly the folds you get.`, `Rekorun ${formatSeconds(run.end.best)}. Her kâğıt, verilen katlama sayısında çözülebilecek şekilde kontrol edilir.`)}</p>
      </Result>
    );
  }
  return <Sheet key={`${run.key}-${level}`} level={level} onSolved={() => { if (level + 1 < NEEDED.length) setLevel(level + 1); else run.finish(+((performance.now() - start) / 1000).toFixed(1)); }} />;
}
