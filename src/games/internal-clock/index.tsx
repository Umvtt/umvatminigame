import { useCallback, useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import { markPlayed } from "../../lib/progress";
import { play } from "../../lib/sound";

const TARGETS = [10, 30, 60] as const;
type Target = (typeof TARGETS)[number];
type Attempt = { target: Target; got: number; at: number };
export const HISTORY_KEY = "internal-clock:history";

const err = (a: Attempt) => (a.got - a.target) / a.target;
const pct = (r: number) => `${Math.abs(r * 100).toFixed(1)}%`;
const sec = (s: number) => `${s.toFixed(2)}s`;

function verdict(r: number) {
  const a = Math.abs(r);
  if (a < 0.02) return "Like a metronome.";
  if (a < 0.05) return "Very close.";
  if (a < 0.12) return "Not bad at all.";
  if (a < 0.25) return "Your clock wandered.";
  return "Time is a construct, apparently.";
}

/** The length of your inner minute, from all attempts (scaled to a 60s target). */
function innerMinute(h: Attempt[]) {
  if (!h.length) return null;
  const avg = h.reduce((s, a) => s + a.got / a.target, 0) / h.length;
  return avg * 60;
}

export default function InternalClock() {
  const [history, setHistory] = useLocalStorage<Attempt[]>(HISTORY_KEY, []);
  const [target, setTarget] = useState<Target>(30);
  const [phase, setPhase] = useState<"pick" | "running" | "done">("pick");
  const [last, setLast] = useState<Attempt | null>(null);
  const startedAt = useRef(0);
  const stopBtn = useRef<HTMLButtonElement>(null);

  const start = () => {
    startedAt.current = performance.now();
    setPhase("running");
    play("tap");
    requestAnimationFrame(() => stopBtn.current?.focus({ preventScroll: true }));
  };

  const stop = useCallback(() => {
    const got = (performance.now() - startedAt.current) / 1000;
    const a: Attempt = { target, got, at: Date.now() };
    setLast(a);
    setHistory([...history, a].slice(-30));
    setPhase("done");
    markPlayed("internal-clock");
    play(Math.abs(err(a)) < 0.05 ? "chord" : "reveal");
  }, [target, history, setHistory]);

  // Space or Enter stops it from anywhere on the page
  useEffect(() => {
    if (phase !== "running") return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); stop(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, stop]);

  const sameTarget = history.filter((a) => a.target === target);
  const bestErr = sameTarget.length ? Math.min(...sameTarget.map((a) => Math.abs(err(a)))) : null;
  const minute = innerMinute(history);

  if (phase === "done" && last) {
    const r = err(last);
    const isBest = bestErr !== null && Math.abs(r) <= bestErr + 1e-9 && sameTarget.length > 1;
    const span = Math.max(last.target, last.got) * 1.15;
    return (
      <Result
        slug="internal-clock"
        eyebrow={`Target ${last.target} seconds${isBest ? " · new best" : ""}`}
        title={verdict(r)}
        stat={{ value: sec(last.got), label: r < 0 ? `${pct(r)} early` : `${pct(r)} late` }}
        onReplay={() => setPhase("pick")}
        replayLabel="Try again"
        share={`Doodad · Internal Clock: I stopped a ${last.target}s timer at ${sec(last.got)} (${pct(r)} ${r < 0 ? "early" : "late"}).`}
      >
        <div className="ic-line" aria-hidden>
          <div className="ic-track">
            <i className="ic-target" style={{ left: `${(last.target / span) * 100}%` }}><span className="mono">{last.target}s</span></i>
            <i className="ic-you" style={{ left: `${(last.got / span) * 100}%` }}><span className="mono">you</span></i>
          </div>
        </div>
        <p className="lede">
          You stopped {Math.abs(last.got - last.target).toFixed(2)} seconds {r < 0 ? "too early" : "too late"}.
          {minute !== null && history.length >= 3 && <> Across all your tries, your inner minute is about <strong>{minute.toFixed(1)} seconds</strong> long.</>}
        </p>
        {sameTarget.length > 1 && (
          <ol className="ic-history mono" aria-label={`Your last ${Math.min(10, sameTarget.length)} tries at ${target} seconds`}>
            {sameTarget.slice(-10).map((a, i) => {
              const e = err(a);
              return (
                <li key={a.at + i} title={sec(a.got)}>
                  <i style={{ height: `${Math.min(100, Math.abs(e) * 400)}%` }} className={e < 0 ? "is-early" : "is-late"} />
                  <span>{e < 0 ? "−" : "+"}{Math.abs(e * 100).toFixed(0)}%</span>
                </li>
              );
            })}
          </ol>
        )}
      </Result>
    );
  }

  if (phase === "running") {
    return (
      <div className="ic ic-running">
        <div className="ic-orb" aria-hidden><i /><i /><i /></div>
        <p className="ic-say">Counting. Silently. Stop at exactly <strong>{target} seconds</strong>.</p>
        <button ref={stopBtn} type="button" className="button button-lg ic-stop" onClick={stop}>Stop</button>
        <p className="mono ic-hint">Space or Enter also stops it. No peeking at clocks.</p>
        <span className="visually-hidden" role="status">Timer running</span>
      </div>
    );
  }

  return (
    <div className="ic">
      <p className="ic-say">How long should your clock run?</p>
      <div className="ic-targets" role="radiogroup" aria-label="Target time">
        {TARGETS.map((t) => (
          <button key={t} type="button" role="radio" aria-checked={target === t} className={`ic-target-btn ${target === t ? "is-on" : ""}`} onClick={() => { setTarget(t); play("tick"); }}>
            <strong className="mono">{t}</strong><span>seconds</span>
          </button>
        ))}
      </div>
      <button type="button" className="button button-lg" onClick={start}>Start the clock <span className="arrow" aria-hidden>→</span></button>
      <p className="mono ic-hint">
        {bestErr !== null ? `Your best at ${target}s: off by ${pct(bestErr)}` : "There's no clock on screen. That's the point."}
        {minute !== null && history.length >= 3 ? ` · Your inner minute: ${minute.toFixed(1)}s` : ""}
      </p>
    </div>
  );
}
