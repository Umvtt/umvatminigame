import { useEffect, useMemo, useRef, useState } from "react";
import Result from "../../components/Result";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import { markPlayed } from "../../lib/progress";
import { sparkle } from "../../lib/celebrate";
import { play } from "../../lib/sound";
import { useOnStart } from "../_kit";
import { tx } from "../../lib/i18n";

export const BEST_KEY = "pixel-hunt:best";
const LEVELS = 10;
const PENALTY = 3;

type Level = { cols: number; rows: number; odd: number; hue: number; sat: number; light: number; diff: number };

/** Each level: more tiles, and the odd one is a little closer to the rest. */
function makeLevel(n: number, narrow: boolean): Level {
  const cols = Math.min(narrow ? 10 : 18, 4 + n * (narrow ? 0.7 : 1.4)) | 0;
  const rows = Math.max(3, Math.round(cols * (narrow ? 1.25 : 0.56)));
  const diff = 16 * Math.pow(0.76, n); // lightness difference, in %
  const light = 38 + Math.random() * 26;
  return { cols, rows, odd: Math.floor(Math.random() * cols * rows), hue: Math.floor(Math.random() * 360), sat: 45 + Math.random() * 30, light, diff: Math.max(1.2, diff) * (Math.random() < 0.5 ? 1 : -1) };
}

const fmt = (s: number) => `${s.toFixed(1)}${tx("s", " sn")}`;

export default function PixelHunt() {
  const [best, setBest] = useLocalStorage<number | null>(BEST_KEY, null);
  const [phase, setPhase] = useState<"intro" | "play" | "found" | "done">("intro");
  const [n, setN] = useState(0);
  const [level, setLevel] = useState<Level | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [penalty, setPenalty] = useState(0);
  const [miss, setMiss] = useState<number | null>(null);
  const [finest, setFinest] = useState(99);
  const [newBest, setNewBest] = useState(false);
  const startAt = useRef(0);
  const raf = useRef(0);
  const narrow = useMemo(() => window.matchMedia("(max-width: 700px)").matches, []);

  const begin = () => {
    setN(0);
    setPenalty(0);
    setFinest(99);
    setNewBest(false);
    setLevel(makeLevel(0, narrow));
    startAt.current = performance.now();
    setElapsed(0);
    setPhase("play");
    play("tap");
  };

  // the clock only runs while you're searching
  useEffect(() => {
    if (phase !== "play") return;
    const tick = () => { setElapsed((performance.now() - startAt.current) / 1000); raf.current = requestAnimationFrame(tick); };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [phase]);

  const pick = (i: number) => {
    if (phase !== "play" || !level) return;
    if (i === level.odd) {
      setFinest((f) => Math.min(f, Math.abs(level.diff)));
      sparkle(document.querySelector(`.ph-tile[data-i="${level.odd}"]`));
      setPhase("found");
      play("success");
      window.setTimeout(() => {
        if (n + 1 >= LEVELS) {
          const total = (performance.now() - startAt.current) / 1000 + penalty;
          setElapsed(total - penalty);
          setPhase("done");
          markPlayed("pixel-hunt");
          if (best === null || total < best) { setNewBest(best !== null); setBest(+total.toFixed(1)); }
          play("chord");
          return;
        }
        setN(n + 1);
        setLevel(makeLevel(n + 1, narrow));
        setPhase("play");
      }, 650);
    } else {
      setPenalty((p) => p + PENALTY);
      setMiss(i);
      play("thud");
      window.setTimeout(() => setMiss(null), 400);
    }
  };

  useOnStart(() => { if (phase === "intro") begin(); });

  if (phase === "intro") {
    return (
      <div className="ph-intro">
        <div className="ph-demo" aria-hidden>
          {Array.from({ length: 24 }, (_, i) => <i key={i} className={i === 14 ? "is-odd" : ""} />)}
        </div>
        <div>
          <p className="lede">{tx(`One tile is a slightly different colour. Click it. Ten rounds, each one subtler than the last. Wrong clicks cost ${PENALTY} seconds.`, `Karelerden biri biraz farklı renkte. Ona tıkla. On tur var, her biri bir öncekinden daha zor. Yanlış tıklama ${PENALTY} saniye ekler.`)}</p>
          <p className="mono ph-sub">{best !== null ? tx(`Your best: ${fmt(best)}`, `Rekorun: ${fmt(best)}`) : tx("About a minute, if your eyes are good.", "Gözlerin iyiyse yaklaşık bir dakika.")}</p>
          
        </div>
      </div>
    );
  }

  if (phase === "done") {
    const total = elapsed + penalty;
    return (
      <Result
        slug="pixel-hunt"
        eyebrow={newBest ? tx("All ten found · new best", "Onu da bulundu · yeni rekor") : tx("All ten found", "Onu da bulundu")}
        title={finest < 2 ? tx("Eyes like a hawk.", "Şahin gözlü.") : finest < 4 ? tx("Sharp eyes.", "Keskin gözler.") : tx("Found them all.", "Hepsini buldun.")}
        stat={{ value: fmt(total), label: penalty ? tx(`incl. ${penalty}s penalty`, `${penalty} sn ceza dahil`) : tx("total time", "toplam süre") }}
        onReplay={begin}
        share={tx(`Doodad · Pixel Hunt: all ten in ${fmt(total)}. I spotted a colour just ${finest.toFixed(1)}% different.`, `Doodad · Piksel Avı: onu da ${fmt(total)} içinde. Sadece %${finest.toFixed(1)} farklı bir rengi yakaladım.`)}
      >
        <p className="lede">{tx(<>The faintest one you spotted was just <strong>{finest.toFixed(1)}%</strong> lighter or darker than the tiles around it.</>, <>Yakaladığın en silik fark, etrafındaki karelerden sadece <strong>%{finest.toFixed(1)}</strong> daha açık ya da koyuydu.</>)}{best !== null && !newBest ? tx(` Your best is ${fmt(best)}.`, ` Rekorun ${fmt(best)}.`) : ""}</p>
      </Result>
    );
  }

  if (!level) return null;
  const total = level.cols * level.rows;
  const base = `hsl(${level.hue} ${level.sat}% ${level.light}%)`;
  const odd = `hsl(${level.hue} ${level.sat}% ${level.light + level.diff}%)`;

  return (
    <div className="ph">
      <div className="ph-head mono">
        <ol className="ph-pips" aria-label={tx(`Round ${n + 1} of ${LEVELS}`, `Tur ${n + 1} / ${LEVELS}`)}>
          {Array.from({ length: LEVELS }, (_, k) => <li key={k} className={k < n ? "is-done" : k === n ? "is-now" : ""} />)}
        </ol>
        <span>{fmt(elapsed + penalty)}{penalty ? <em> (+{penalty}{tx("s", " sn")})</em> : null}</span>
      </div>
      <div
        className={`ph-grid ${phase === "found" ? "is-found" : ""}`}
        style={{ gridTemplateColumns: `repeat(${level.cols}, 1fr)` }}
        role="group"
        aria-label={tx(`Round ${n + 1}: ${total} tiles. One is a different colour. Use the arrow keys to move.`, `Tur ${n + 1}: ${total} kare. Biri farklı renkte. Ok tuşlarıyla gezin.`)}
        onKeyDown={(e) => {
          const cur = Number((document.activeElement as HTMLElement)?.dataset.i ?? -1);
          if (cur < 0) return;
          const move = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: level.cols, ArrowUp: -level.cols }[e.key];
          if (!move) return;
          e.preventDefault();
          const next = Math.max(0, Math.min(total - 1, cur + move));
          e.currentTarget.querySelector<HTMLElement>(`[data-i="${next}"]`)?.focus();
        }}
      >
        {Array.from({ length: total }, (_, i) => (
          <button
            key={`${n}-${i}`}
            type="button"
            className={`ph-tile ${phase === "found" && i === level.odd ? "is-odd" : ""} ${miss === i ? "is-miss" : ""}`}
            style={{ background: i === level.odd ? odd : base }}
            onClick={() => pick(i)}
            aria-label={tx(`Tile ${i + 1}`, `Kare ${i + 1}`)}
            data-i={i}
            tabIndex={i === 0 ? 0 : -1}
          />
        ))}
      </div>
      <p className="game-note mono" aria-live="polite">
        {phase === "found"
          ? tx(`Found it. That one was ${Math.abs(level.diff).toFixed(1)}% ${level.diff > 0 ? "lighter" : "darker"}.`, `Buldun. O kare %${Math.abs(level.diff).toFixed(1)} daha ${level.diff > 0 ? "açıktı" : "koyuydu"}.`)
          : tx(`Round ${n + 1}: ${total} tiles. Difference: ${Math.abs(level.diff).toFixed(1)}%.`, `Tur ${n + 1}: ${total} kare. Fark: %${Math.abs(level.diff).toFixed(1)}.`)}
      </p>
    </div>
  );
}
