import { useEffect, useMemo, useRef, useState } from "react";
import { useLocalStorage } from "../../hooks/useLocalStorage";

const ROUNDS = 8;
const FLASH_MS = 1200;
const VW = 640;
const VH = 360;

type Round = { n: number; dots: [number, number, number][]; guess?: number };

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
    out.push([best[0], best[1], 2.2 + Math.random() * 2.2]);
  }
  return out;
}

const pct = (r: number) => `${r >= 0 ? "+" : "−"}${Math.round(Math.abs(r) * 100)}%`;
const ratio = (r: Round) => (r.guess ?? 0) / r.n - 1;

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
  Math.abs(b) < 0.06 ? "almost exactly right" : b < 0 ? `${Math.round(-b * 100)}% too low` : `${Math.round(b * 100)}% too high`;

function Chart({ rounds }: { rounds: Round[] }) {
  // log-log plot of guess vs actual, with the "perfect" diagonal
  const lo = Math.log(4), hi = Math.log(700);
  const sx = (v: number) => 40 + ((Math.log(v) - lo) / (hi - lo)) * 520;
  const sy = (v: number) => 300 - ((Math.log(Math.max(4, Math.min(700, v))) - lo) / (hi - lo)) * 270;
  const ticks = [5, 10, 25, 50, 100, 250, 500];
  return (
    <svg className="bp-chart" viewBox="0 0 580 340" role="img" aria-label="Your guesses plotted against the real counts">
      {ticks.map((t) => (
        <g key={t}>
          <line className="grid" x1={sx(t)} x2={sx(t)} y1={30} y2={300} />
          <line className="grid" x1={40} x2={560} y1={sy(t)} y2={sy(t)} />
          <text className="tick" x={sx(t)} y={320} textAnchor="middle">{t}</text>
          <text className="tick" x={32} y={sy(t) + 3} textAnchor="end">{t}</text>
        </g>
      ))}
      <line className="ideal" x1={sx(4)} y1={sy(4)} x2={sx(700)} y2={sy(700)} />
      <text className="tick" x={sx(420)} y={sy(520) - 8} textAnchor="middle">perfect</text>
      {rounds.map((r, i) => (
        <g key={i}>
          <line className="miss" x1={sx(r.n)} y1={sy(r.n)} x2={sx(r.n)} y2={sy(r.guess ?? r.n)} />
          <circle className="pt" cx={sx(r.n)} cy={sy(r.guess ?? r.n)} r="4.5" style={{ animationDelay: `${0.2 + i * 0.08}s` }} />
        </g>
      ))}
      <text className="axis" x={300} y={338} textAnchor="middle">actual</text>
      <text className="axis" x={10} y={18}>your guess</text>
    </svg>
  );
}

export default function Ballpark() {
  const [best, setBest] = useLocalStorage<number | null>("ballpark:best-error", null);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<"intro" | "show" | "guess" | "reveal" | "done">("intro");
  const [value, setValue] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const nextBtn = useRef<HTMLButtonElement>(null);

  const begin = () => {
    setRounds(makeCounts().map((n) => ({ n, dots: scatter(n) })));
    setI(0);
    setValue("");
    setPhase("show");
  };

  useEffect(() => {
    if (phase === "show") {
      const t = window.setTimeout(() => setPhase("guess"), FLASH_MS);
      return () => window.clearTimeout(t);
    }
    if (phase === "guess") input.current?.focus();
    if (phase === "reveal") nextBtn.current?.focus();
  }, [phase, i]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const g = Math.round(Number(value));
    if (!g || g < 1) return;
    setRounds((rs) => rs.map((r, k) => (k === i ? { ...r, guess: g } : r)));
    setPhase("reveal");
  };

  const next = () => {
    if (i + 1 >= ROUNDS) {
      setPhase("done");
      return;
    }
    setI(i + 1);
    setValue("");
    setPhase("show");
  };

  const result = useMemo(() => (phase === "done" ? summary(rounds) : null), [phase, rounds]);
  useEffect(() => {
    if (result && (best === null || result.err < best)) setBest(result.err);
  }, [result, best, setBest]);

  const r = rounds[i];

  if (phase === "intro") {
    return (
      <div className="bp bp-intro">
        <p className="lede">A cloud of dots will appear for just over a second. Don't count them. Just say how many you think there were.</p>
        <p className="mono bp-sub">{ROUNDS} rounds · about two minutes{best !== null ? ` · your best: within ${Math.round(best * 100)}%` : ""}</p>
        <button type="button" className="button" onClick={begin}>Start <span className="arrow" aria-hidden>→</span></button>
      </div>
    );
  }

  if (phase === "done" && result) {
    return (
      <div className="bp bp-done">
        <p className="eyebrow mono">Your ballpark</p>
        <h2 className="bp-headline">
          On average you guess <em>{describe(result.bias)}</em>.
        </h2>
        <p className="lede">
          {result.small !== null && result.large !== null
            ? <>With small groups (under 50) you were {describe(result.small)}; with big ones, {describe(result.large)}. </>
            : null}
          Typically your guesses landed within {Math.round(result.err * 100)}% of the real number.
          {result.large !== null && result.large < -0.12 ? " Most people undercount big crowds, so you're in good company." : ""}
        </p>
        <Chart rounds={rounds} />
        <ol className="bp-list mono">
          {rounds.map((x, k) => (
            <li key={k}><span>{x.n} dots</span><span>you said {x.guess}</span><span className={Math.abs(ratio(x)) < 0.1 ? "good" : ""}>{pct(ratio(x))}</span></li>
          ))}
        </ol>
        <button type="button" className="button" onClick={begin}>Play again <span className="arrow" aria-hidden>→</span></button>
      </div>
    );
  }

  return (
    <div className="bp">
      <div className="bp-head mono">
        <span>Round {i + 1} / {ROUNDS}</span>
        <span>{phase === "show" ? "Look" : phase === "guess" ? "How many?" : "Result"}</span>
      </div>
      <div className="bp-field">
        <svg viewBox={`0 0 ${VW} ${VH}`} aria-hidden>
          {(phase === "show" || phase === "reveal") && r.dots.map(([x, y, s], k) => <circle key={k} cx={x} cy={y} r={s} />)}
        </svg>
        {phase === "show" && <div key={i} className="bp-timer" />}
        {phase === "guess" && <p className="bp-gone mono">Gone. How many were there?</p>}
        {phase === "reveal" && (
          <div className="bp-reveal">
            <strong>{r.n}</strong>
            <span className="mono">You said {r.guess} · {pct(ratio(r))}</span>
          </div>
        )}
      </div>
      {phase === "guess" && (
        <form className="bp-form" onSubmit={submit}>
          <label className="visually-hidden" htmlFor="bp-guess">Your guess</label>
          <input id="bp-guess" ref={input} className="bp-input mono" type="number" inputMode="numeric" min={1} max={100000} placeholder="Your guess" value={value} onChange={(e) => setValue(e.target.value)} />
          <button type="submit" className="button" disabled={!value}>Guess <span className="arrow" aria-hidden>→</span></button>
        </form>
      )}
      {phase === "reveal" && (
        <div className="bp-form">
          <button ref={nextBtn} type="button" className="button" onClick={next}>
            {i + 1 >= ROUNDS ? "See your results" : "Next round"} <span className="arrow" aria-hidden>→</span>
          </button>
        </div>
      )}
    </div>
  );
}
