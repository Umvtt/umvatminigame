import { useEffect, useMemo, useRef, useState } from "react";
import Result from "../../components/Result";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import { prefersReducedMotion } from "../../hooks/useReducedMotion";
import { markPlayed } from "../../lib/progress";
import { confetti, sparkle } from "../../lib/celebrate";
import { play } from "../../lib/sound";
import { useOnStart } from "../_kit";
import { tx } from "../../lib/i18n";

const ROUNDS = 8;
const FLASH_MS = 1200;
const LEAD_MS = 750;
const VW = 640;
const VH = 360;

type Round = { n: number; dots: [number, number, number][]; guess?: number };
type Phase = "intro" | "lead" | "show" | "guess" | "reveal" | "done";

/** One count from each range, plus a few extra, in random order. */
function makeCounts(): number[] {
  const ranges: [number, number][] = [[6, 15], [15, 35], [35, 70], [70, 140], [140, 260], [260, 450]];
  const pick = ([a, b]: [number, number]) => Math.round(Math.exp(Math.log(a) + Math.random() * (Math.log(b) - Math.log(a))));
  const counts = ranges.map(pick);
  while (counts.length < ROUNDS) counts.push(pick(ranges[Math.floor(Math.random() * ranges.length)]));
  return counts.sort(() => Math.random() - 0.5);
}

/** Scatter n dots without too much overlap. */
function scatter(n: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  const minGap = Math.max(5, 30 - Math.sqrt(n) * 1.3);
  for (let i = 0; i < n; i++) {
    let best: [number, number] = [0, 0];
    let bestD = -1;
    for (let k = 0; k < 12; k++) {
      const x = 16 + Math.random() * (VW - 32), y = 16 + Math.random() * (VH - 32);
      let d = Infinity;
      for (const [ox, oy] of out) d = Math.min(d, Math.hypot(ox - x, oy - y));
      if (d > bestD) { bestD = d; best = [x, y]; }
      if (d >= minGap) break;
    }
    out.push([best[0], best[1], 2.4 + Math.random() * 2.2]);
  }
  return out;
}

const ratio = (r: Round) => (r.guess ?? 0) / r.n - 1;
const pct = (r: number) => `${Math.round(Math.abs(r) * 100)}%`;

/** How close a guess was, in words (never just a colour). */
function verdict(r: number) {
  const a = Math.abs(r);
  if (a < 0.05) return { word: tx("Spot on", "Tam isabet"), tone: "great" };
  if (a < 0.15) return { word: tx("Very close", "Çok yakın"), tone: "good" };
  if (a < 0.35) return { word: tx("In the ballpark", "Aşağı yukarı"), tone: "ok" };
  return { word: tx("Way off", "Çok uzak"), tone: "off" };
}
const direction = (r: number) => (Math.abs(r) < 0.005 ? "exact" : r < 0 ? "low" : "high");
const directionText = (r: number) => ({ exact: tx("exactly right", "tam doğru"), low: tx("too low", "düşük"), high: tx("too high", "yüksek") })[direction(r)];

function summary(rounds: Round[]) {
  const logs = rounds.map((r) => Math.log((r.guess ?? 1) / r.n));
  const bias = Math.exp(logs.reduce((a, b) => a + b, 0) / logs.length) - 1;
  const err = Math.exp(logs.reduce((a, b) => a + Math.abs(b), 0) / logs.length) - 1;
  const part = (f: (r: Round) => boolean) => {
    const sel = rounds.filter(f);
    if (!sel.length) return null;
    return Math.exp(sel.reduce((a, r) => a + Math.log((r.guess ?? 1) / r.n), 0) / sel.length) - 1;
  };
  return { bias, err, small: part((r) => r.n < 50), large: part((r) => r.n >= 50) };
}

const describe = (b: number) =>
  Math.abs(b) < 0.06
    ? tx("almost exactly right", "neredeyse tam doğru")
    : b < 0
      ? tx(`about ${Math.round(-b * 100)}% too low`, `yaklaşık %${Math.round(-b * 100)} düşük`)
      : tx(`about ${Math.round(b * 100)}% too high`, `yaklaşık %${Math.round(b * 100)} yüksek`);

/** Counts up to n quickly (instantly with reduced motion). */
function useCountUp(n: number, run: boolean) {
  const [v, setV] = useState(run ? 0 : n);
  useEffect(() => {
    if (!run || prefersReducedMotion()) { setV(n); return; }
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 650);
      setV(Math.round(n * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [n, run]);
  return v;
}

function Chart({ rounds }: { rounds: Round[] }) {
  // log-log plot of guess vs actual, with the "perfect" diagonal
  const lo = Math.log(4), hi = Math.log(700);
  const sx = (v: number) => 44 + ((Math.log(v) - lo) / (hi - lo)) * 516;
  const sy = (v: number) => 296 - ((Math.log(Math.max(4, Math.min(700, v))) - lo) / (hi - lo)) * 266;
  const ticks = [5, 10, 25, 50, 100, 250, 500];
  return (
    <figure className="bp-figure">
      <svg className="bp-chart" viewBox="0 0 580 336" role="img" aria-label={tx("Chart of your guesses against the real counts. Points above the dashed line were guesses that were too high, points below were too low.", "Tahminlerinin gerçek sayılarla karşılaştırması. Kesikli çizginin üstündeki noktalar fazla, altındakiler az tahminler.")}>
        <path className="zone-high" d={`M${sx(4)} ${sy(4)} L${sx(700)} ${sy(700)} L${sx(4)} ${sy(700)} Z`} />
        {ticks.map((t) => (
          <g key={t}>
            <line className="grid" x1={sx(t)} x2={sx(t)} y1={30} y2={296} />
            <line className="grid" x1={44} x2={560} y1={sy(t)} y2={sy(t)} />
            <text className="tick" x={sx(t)} y={314} textAnchor="middle">{t}</text>
            <text className="tick" x={36} y={sy(t) + 3} textAnchor="end">{t}</text>
          </g>
        ))}
        <line className="ideal" x1={sx(4)} y1={sy(4)} x2={sx(700)} y2={sy(700)} />
        <text className="zone-label" x={sx(6)} y={sy(260)}>{tx("guessed too high", "fazla tahmin")}</text>
        <text className="zone-label" x={sx(120)} y={sy(9)}>{tx("guessed too low", "az tahmin")}</text>
        {rounds.map((r, i) => (
          <g key={i} className="bp-point" style={{ animationDelay: `${0.15 + i * 0.07}s` }}>
            <line className="miss" x1={sx(r.n)} y1={sy(r.n)} x2={sx(r.n)} y2={sy(r.guess ?? r.n)} />
            <circle className="pt" cx={sx(r.n)} cy={sy(r.guess ?? r.n)} r="5" />
          </g>
        ))}
        <text className="axis" x={302} y={334} textAnchor="middle">{tx("real number of dots", "gerçek nokta sayısı")}</text>
        <text className="axis" x={8} y={16}>{tx("your guess", "tahminin")}</text>
      </svg>
      <figcaption className="mono">
        {tx("Each point is one round. On the dashed line means you were exactly right; the further a point sits from it, the bigger the miss.", "Her nokta bir tur. Kesikli çizginin üstündeysen tam bildin; çizgiden ne kadar uzaksa o kadar ıskaladın.")}
      </figcaption>
    </figure>
  );
}

export default function Ballpark() {
  const [best, setBest] = useLocalStorage<number | null>("ballpark:best-error", null);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<Phase>("intro");
  const [value, setValue] = useState("");
  const [newBest, setNewBest] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const nextBtn = useRef<HTMLButtonElement>(null);

  const begin = () => {
    setRounds(makeCounts().map((n) => ({ n, dots: scatter(n) })));
    setI(0);
    setValue("");
    setNewBest(false);
    setPhase("lead");
    play("tap");
  };

  // lead-in -> flash -> guess
  useEffect(() => {
    if (phase === "lead") {
      const t = window.setTimeout(() => setPhase("show"), prefersReducedMotion() ? 250 : LEAD_MS);
      return () => window.clearTimeout(t);
    }
    if (phase === "show") {
      play("blip");
      const t = window.setTimeout(() => setPhase("guess"), FLASH_MS);
      return () => window.clearTimeout(t);
    }
    if (phase === "guess") input.current?.focus({ preventScroll: true });
    if (phase === "reveal") nextBtn.current?.focus({ preventScroll: true });
  }, [phase, i]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const g = Math.round(Number(value));
    if (!g || g < 1) return;
    const r = g / rounds[i].n - 1;
    setRounds((rs) => rs.map((x, k) => (k === i ? { ...x, guess: g } : x)));
    setPhase("reveal");
    play("reveal");
    if (Math.abs(r) < 0.15) window.setTimeout(() => play("success"), 650);
    if (Math.abs(r) < 0.08) window.setTimeout(() => confetti(document.querySelector(".bp-reveal") ?? undefined, 24), 650);
    else if (Math.abs(r) < 0.15) window.setTimeout(() => sparkle(document.querySelector(".bp-reveal")), 650);
  };

  const next = () => {
    if (i + 1 >= ROUNDS) {
      setPhase("done");
      return;
    }
    setI(i + 1);
    setValue("");
    setPhase("lead");
  };

  const result = useMemo(() => (phase === "done" ? summary(rounds) : null), [phase, rounds]);
  useEffect(() => {
    if (!result) return;
    markPlayed("ballpark");
    play("chord");
    if (best === null || result.err < best) {
      setBest(result.err);
      setNewBest(best !== null);
    }
  }, [result]);

  const r = rounds[i];
  const counted = useCountUp(r?.n ?? 0, phase === "reveal");

  useOnStart(() => { if (phase === "intro") begin(); });

  if (phase === "intro") {
    return (
      <div className="bp-intro">
        <div className="bp-intro-demo" aria-hidden>
          {Array.from({ length: 23 }, (_, k) => (
            <i key={k} style={{ left: `${((k * 0.618034 + 0.13) % 1) * 90 + 4}%`, top: `${((k * 0.7548777 + 0.41) % 1) * 80 + 8}%`, animationDelay: `${k * 0.04}s` }} />
          ))}
        </div>
        <div>
          <p className="lede">{tx("Dots flash up for just over a second. Don't try to count them. Just say how many you think you saw.", "Noktalar bir saniyeden biraz uzun görünüp kayboluyor. Saymaya çalışma. Kaç tane gördüğünü düşünüyorsan onu söyle.")}</p>
          <p className="mono bp-sub">{tx(`${ROUNDS} rounds · about two minutes`, `${ROUNDS} tur · yaklaşık iki dakika`)}{best !== null ? tx(` · your best: typically within ${Math.round(best * 100)}%`, ` · en iyin: genelde %${Math.round(best * 100)} içinde`) : ""}</p>
          
        </div>
      </div>
    );
  }

  if (phase === "done" && result) {
    const share = tx(`Doodad · Ballpark: I guess ${describe(result.bias)} and typically miss by ${Math.round(result.err * 100)}%.`, `Doodad · Göz Kararı: Tahminlerim ${describe(result.bias)}, genelde %${Math.round(result.err * 100)} ıskalıyorum.`);
    return (
      <Result
        slug="ballpark"
        eyebrow={newBest ? tx("Your ballpark · new best", "Göz kararın · yeni rekor") : tx("Your ballpark", "Göz kararın")}
        title={tx(<>You guess <em>{describe(result.bias)}</em>.</>, <>Tahminlerin <em>{describe(result.bias)}</em>.</>)}
        stat={{ value: `±${Math.round(result.err * 100)}%`, label: tx("typical miss", "ortalama sapma") }}
        onReplay={begin}
        share={share}
      >
        <p className="lede">
          {result.small !== null && result.large !== null && (
            tx(<>With small groups (under 50) you were {describe(result.small)}; with big ones, {describe(result.large)}. </>, <>Küçük gruplarda (50'nin altı) {describe(result.small)}; büyüklerde {describe(result.large)}. </>)
          )}
          {result.large !== null && result.large < -0.12 ? tx("Most people undercount big crowds, so you're in good company.", "Çoğu insan kalabalıkları az sayar, yalnız değilsin.") : tx("Most people are better with small groups than big ones.", "Çoğu insan küçük gruplarda büyüklerden daha iyidir.")}
        </p>
        <Chart rounds={rounds} />
        <table className="bp-table mono">
          <thead>
            <tr><th scope="col">{tx("Round", "Tur")}</th><th scope="col">{tx("Dots", "Nokta")}</th><th scope="col">{tx("You said", "Tahmin")}</th><th scope="col">{tx("Off by", "Sapma")}</th></tr>
          </thead>
          <tbody>
            {rounds.map((x, k) => {
              const v = verdict(ratio(x));
              return (
                <tr key={k}>
                  <td>{k + 1}</td>
                  <td>{x.n}</td>
                  <td>{x.guess}</td>
                  <td className={`tone-${v.tone}`}>{pct(ratio(x))} {direction(ratio(x)) === "low" ? tx("↓ low", "↓ az") : direction(ratio(x)) === "high" ? tx("↑ high", "↑ fazla") : tx("exact", "tam")}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Result>
    );
  }

  const rr = r && r.guess !== undefined ? ratio(r) : 0;
  const v = verdict(rr);
  const max = r ? Math.max(r.n, r.guess ?? 0) : 1;

  return (
    <div className="bp">
      <div className="bp-head">
        <ol className="bp-pips" aria-label={tx(`Round ${i + 1} of ${ROUNDS}`, `Tur ${i + 1} / ${ROUNDS}`)}>
          {Array.from({ length: ROUNDS }, (_, k) => (
            <li key={k} className={k < i ? "is-done" : k === i ? "is-now" : ""} />
          ))}
        </ol>
        <span className="mono">{tx(`Round ${i + 1} of ${ROUNDS}`, `Tur ${i + 1} / ${ROUNDS}`)}</span>
      </div>

      <div className={`bp-field is-${phase}`}>
        <svg viewBox={`0 0 ${VW} ${VH}`} aria-hidden>
          {(phase === "show" || phase === "reveal") &&
            r.dots.map(([x, y, s], k) => <circle key={`${i}-${k}`} cx={x} cy={y} r={s} style={{ animationDelay: `${(k % 12) * 8}ms` }} />)}
        </svg>
        {phase === "lead" && (
          <div key={`lead-${i}`} className="bp-lead">
            <span className="mono">{tx(`Round ${i + 1}`, `Tur ${i + 1}`)}</span>
            <strong>{tx("Look", "Bak")}</strong>
          </div>
        )}
        {phase === "show" && <div key={`t-${i}`} className="bp-timer" aria-hidden />}
        {phase === "guess" && <p className="bp-gone mono">{tx("Gone. How many were there?", "Gitti. Kaç taneydi?")}</p>}
        {phase === "reveal" && (
          <div className="bp-reveal" role="status">
            <span className="mono bp-reveal-label">{tx("There were", "Gerçek sayı")}</span>
            <strong className="mono">{counted}</strong>
            <span className={`bp-verdict tone-${v.tone}`}>{v.word}</span>
          </div>
        )}
        <span className="visually-hidden" role="status">{phase === "show" ? tx("Dots are showing", "Noktalar görünüyor") : phase === "guess" ? tx("Dots hidden. Enter your guess.", "Noktalar gizlendi. Tahminini yaz.") : ""}</span>
      </div>

      {phase === "guess" && (
        <form className="bp-form" onSubmit={submit}>
          <label className="bp-label mono" htmlFor="bp-guess">{tx("How many dots?", "Kaç nokta?")}</label>
          <div className="bp-input-row">
            <input
              id="bp-guess" ref={input} className="bp-input mono" type="number" inputMode="numeric" min={1} max={100000}
              placeholder={tx("Your guess", "Tahminin")} value={value} onChange={(e) => setValue(e.target.value)} autoComplete="off"
            />
            <button type="submit" className="button button-lg" disabled={!value || Number(value) < 1}>{tx("Guess", "Tahmin et")} <span className="arrow" aria-hidden>→</span></button>
          </div>
        </form>
      )}

      {phase === "reveal" && r.guess !== undefined && (
        <div className="bp-compare">
          <div className="bp-bars" aria-hidden>
            <div className="bp-bar"><span className="mono">{tx("You", "Sen")}</span><i style={{ transform: `scaleX(${r.guess / max})` }} className="is-you" /><b className="mono">{r.guess}</b></div>
            <div className="bp-bar"><span className="mono">{tx("Real", "Gerçek")}</span><i style={{ transform: `scaleX(${r.n / max})` }} /><b className="mono">{r.n}</b></div>
          </div>
          <p className="bp-diff">
            {tx("You said", "Tahminin")} <strong>{r.guess}</strong>.{" "}
            {Math.abs(rr) < 0.005
              ? tx("Exactly right.", "Tam doğru.")
              : tx(
                <>That's {Math.abs(r.guess - r.n)} {r.guess < r.n ? "too few" : "too many"}, <strong>{pct(rr)} {directionText(rr)}</strong>.</>,
                <>{Math.abs(r.guess - r.n)} tane {r.guess < r.n ? "eksik" : "fazla"}, <strong>%{Math.round(Math.abs(rr) * 100)} {directionText(rr)}</strong>.</>,
              )}
          </p>
          <button ref={nextBtn} type="button" className="button button-lg" onClick={next}>
            {i + 1 >= ROUNDS ? tx("See your results", "Sonuçları gör") : tx("Next round", "Sonraki tur")} <span className="arrow" aria-hidden>→</span>
          </button>
        </div>
      )}
    </div>
  );
}
