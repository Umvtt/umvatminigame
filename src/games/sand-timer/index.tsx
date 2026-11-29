import { useRef, useState } from "react";
import Result from "../../components/Result";
import { nudge, sparkle } from "../../lib/celebrate";
import { tx } from "../../lib/i18n";
import { play } from "../../lib/sound";
import { useRun } from "../_kit";

export const BEST_KEY = "sand-timer:best";
// two hourglasses (minutes) and the time to measure exactly
const LEVELS: [number, number, number][] = [[3, 5, 7], [4, 7, 9], [5, 8, 11], [7, 11, 15]];

type Glass = { cap: number; top: number };

/** A classic puzzle: measure an exact time with two hourglasses, flipping them at the right moments. */
function Puzzle({ level, onSolved }: { level: number; onSolved: (moves: number) => void }) {
  const [a, b, target] = LEVELS[level];
  const [g, setG] = useState<Glass[]>([{ cap: a, top: 0 }, { cap: b, top: 0 }]);
  const [t, setT] = useState<number | null>(null); // minutes since the first flip
  const [moves, setMoves] = useState(0);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);

  const flip = (i: number) => {
    if (busy) return;
    setG(g.map((x, k) => (k === i ? { ...x, top: x.cap - x.top } : x)));
    if (t === null) setT(0);
    setMoves(moves + 1);
    play("tick");
  };
  const wait = () => {
    const running = g.filter((x) => x.top > 0);
    if (!running.length || busy || t === null) return;
    const step = Math.min(...running.map((x) => x.top));
    setBusy(true); setMoves(moves + 1);
    // let the sand run for a moment, then jump to the moment a glass empties
    const t0 = performance.now(), from = g.map((x) => x.top), t1 = t;
    const tick = () => {
      const k = Math.min(1, (performance.now() - t0) / 1100);
      setG((cur) => cur.map((x, i) => ({ ...x, top: Math.max(0, from[i] - step * k) })));
      setT(t1 + step * k);
      if (k < 1) requestAnimationFrame(tick);
      else { setG((cur) => cur.map((x, i) => ({ ...x, top: Math.max(0, +(from[i] - step).toFixed(6)) }))); setT(+(t1 + step).toFixed(6)); setBusy(false); play("ding"); }
    };
    requestAnimationFrame(tick);
  };
  const ring = () => {
    if (busy || t === null) return;
    if (Math.abs(t - target) < 1e-6) {
      setMsg(tx(`Exactly ${target} minutes!`, `Tam ${target} dakika!`)); play("success"); sparkle(box.current);
      window.setTimeout(() => onSolved(moves + 1), 1000);
    } else {
      setMsg(tx(`That was ${+t.toFixed(2)} minutes, not ${target}. Start again.`, `Bu ${+t.toFixed(2)} dakikaydı, ${target} değil. Baştan başla.`)); play("thud"); nudge(box.current);
      setG([{ cap: a, top: 0 }, { cap: b, top: 0 }]); setT(null); setMoves(moves + 3);
    }
  };

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Puzzle", "Bulmaca")} <b>{level + 1}</b> / {LEVELS.length}</span><span>{tx(`Moves ${moves}`, `Hamle ${moves}`)}</span></div>
      <div className="st-board" ref={box}>
        <p className="st-goal">{tx(<>Measure exactly <b>{target} minutes</b> with a {a}- and a {b}-minute hourglass.</>, <>{a} ve {b} dakikalık kum saatleriyle tam <b>{target} dakika</b> ölç.</>)}</p>
        <div className="st-glasses">
          {g.map((x, i) => (
            <div key={i} className="st-glass">
              <div className="st-shape" aria-hidden>
                <div className="st-top"><i style={{ height: `${(x.top / x.cap) * 100}%` }} /></div>
                <div className="st-bot"><i style={{ height: `${((x.cap - x.top) / x.cap) * 100}%` }} /></div>
                {x.top > 0 && busy && <span className="st-stream" />}
              </div>
              <span className="mono st-cap">{x.cap} {tx("min", "dk")} · {tx(`${+x.top.toFixed(2)} left on top`, `üstte ${+x.top.toFixed(2)}`)}</span>
              <button type="button" className="button button-ghost" onClick={() => flip(i)} disabled={busy}>⟲ {tx("Flip", "Çevir")}</button>
            </div>
          ))}
        </div>
        <p className="st-clock mono">{t === null ? tx("The clock starts at your first flip.", "Saat ilk çevirişinde başlar.") : tx(`${+t.toFixed(2)} min since you started`, `Başladığından beri ${+t.toFixed(2)} dk`)}</p>
        <div className="kit-row">
          <button type="button" className="button button-ghost" onClick={wait} disabled={busy || t === null || !g.some((x) => x.top > 0)}>{tx("Wait until one runs out", "Biri bitene kadar bekle")} ⏳</button>
          <button type="button" className="button" onClick={ring} disabled={busy || t === null}>🔔 {tx(`Ring at ${target}`, `${target}'da çal`)}</button>
        </div>
      </div>
      <p className="kit-note game-note mono" aria-live="polite">{msg ?? tx("Flip glasses, wait for one to empty, flip again… When exactly the target time has passed, ring the bell. A wrong ring costs 3 moves.", "Kum saatlerini çevir, biri bitene kadar bekle, yine çevir… Tam hedef süre geçince zili çal. Yanlış çalmak 3 hamle götürür.")}</p>
    </div>
  );
}

export default function SandTimer() {
  const run = useRun("sand-timer", BEST_KEY, false);
  const [level, setLevel] = useState(0);
  const [moves, setMoves] = useState(0);
  if (run.end) {
    return (
      <Result
        slug="sand-timer"
        eyebrow={run.end.newBest ? tx("Four puzzles · new best", "Dört bulmaca · yeni rekor") : tx("Four puzzles", "Dört bulmaca")}
        title={run.end.score <= 26 ? tx("Time bends to you.", "Zaman sana boyun eğiyor.") : tx("Time measured.", "Zaman ölçüldü.")}
        stat={{ value: String(run.end.score), label: tx("moves", "hamle") }}
        onReplay={() => { setLevel(0); setMoves(0); run.replay(); }}
        share={tx(`Doodad · Sand Timer: four puzzles in ${run.end.score} moves.`, `Doodad · Kum Saati: dört bulmaca ${run.end.score} hamlede.`)}
      >
        <p className="lede">{tx(`Your best is ${run.end.best} moves. Fewer is better.`, `Rekorun ${run.end.best} hamle. Az olan iyidir.`)}</p>
      </Result>
    );
  }
  return <Puzzle key={`${run.key}-${level}`} level={level} onSolved={(m) => { const all = moves + m; if (level + 1 < LEVELS.length) { setMoves(all); setLevel(level + 1); } else run.finish(all); }} />;
}
