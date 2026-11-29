import { useCallback, useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import { markPlayed } from "../../lib/progress";
import { confetti } from "../../lib/celebrate";
import { play } from "../../lib/sound";
import { setCountdownNote, useOnStart } from "../_kit";
import { gameArt } from "../../lib/sprites";
import { tx } from "../../lib/i18n";

/** A random whole number of seconds, 5 to 15. */
const randomTarget = () => 5 + Math.floor(Math.random() * 11);
type Target = number;
type Attempt = { target: Target; got: number; at: number };
export const HISTORY_KEY = "internal-clock:history";

const err = (a: Attempt) => (a.got - a.target) / a.target;
const pct = (r: number) => `${Math.abs(r * 100).toFixed(1)}%`;
const sec = (s: number) => `${s.toFixed(2)}${tx("s", " sn")}`;

function verdict(r: number) {
  const a = Math.abs(r);
  if (a < 0.02) return tx("Like a metronome.", "Metronom gibisin.");
  if (a < 0.05) return tx("Very close.", "Çok yakın.");
  if (a < 0.12) return tx("Not bad at all.", "Hiç fena değil.");
  if (a < 0.25) return tx("Your clock wandered.", "Saatin biraz şaşmış.");
  return tx("Time is a construct, apparently.", "Zaman da göreceli zaten.");
}

/** The length of your inner minute, from all attempts (scaled to a 60s target). */
function innerMinute(h: Attempt[]) {
  if (!h.length) return null;
  const avg = h.reduce((s, a) => s + a.got / a.target, 0) / h.length;
  return avg * 60;
}

export default function InternalClock() {
  const [history, setHistory] = useLocalStorage<Attempt[]>(HISTORY_KEY, []);
  const [target, setTarget] = useState<Target>(randomTarget);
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

  useOnStart(() => { if (phase === "pick") start(); });
  useEffect(() => { setCountdownNote(tx(`Your target: ${target} seconds`, `Hedefin: ${target} saniye`)); }, [target]);

  const stop = useCallback(() => {
    const got = (performance.now() - startedAt.current) / 1000;
    const a: Attempt = { target, got, at: Date.now() };
    setLast(a);
    setHistory([...history, a].slice(-30));
    setPhase("done");
    markPlayed("internal-clock");
    if (Math.abs(err(a)) < 0.03) window.setTimeout(() => confetti(), 120);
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

  const sameTarget = history;
  const bestErr = sameTarget.length ? Math.min(...sameTarget.map((a) => Math.abs(err(a)))) : null;
  const minute = innerMinute(history);

  if (phase === "done" && last) {
    const r = err(last);
    const isBest = bestErr !== null && Math.abs(r) <= bestErr + 1e-9 && sameTarget.length > 1;
    const span = Math.max(last.target, last.got) * 1.15;
    return (
      <Result
        slug="internal-clock"
        eyebrow={tx(`Target ${last.target} seconds${isBest ? " · new best" : ""}`, `Hedef ${last.target} saniye${isBest ? " · yeni rekor" : ""}`)}
        title={verdict(r)}
        stat={{ value: sec(last.got), label: r < 0 ? tx(`${pct(r)} early`, `${pct(r)} erken`) : tx(`${pct(r)} late`, `${pct(r)} geç`) }}
        onReplay={() => { setTarget(randomTarget()); setPhase("pick"); }}
        replayLabel={tx("Try again", "Tekrar dene")}
        share={tx(`Doodad · Internal Clock: I stopped a ${last.target}s timer at ${sec(last.got)} (${pct(r)} ${r < 0 ? "early" : "late"}).`, `Doodad · İç Saat: ${last.target} saniyelik sayacı ${sec(last.got)} anında durdurdum (%${Math.abs(r * 100).toFixed(1)} ${r < 0 ? "erken" : "geç"}).`)}
      >
        <div className="ic-line" aria-hidden>
          <div className="ic-track">
            <i className="ic-target" style={{ left: `${(last.target / span) * 100}%` }}><span className="mono">{last.target}{tx("s", " sn")}</span></i>
            <i className="ic-you" style={{ left: `${(last.got / span) * 100}%` }}><span className="mono">{tx("you", "sen")}</span></i>
          </div>
        </div>
        <p className="lede">
          {tx(`You stopped ${Math.abs(last.got - last.target).toFixed(2)} seconds ${r < 0 ? "too early" : "too late"}.`, `${Math.abs(last.got - last.target).toFixed(2)} saniye ${r < 0 ? "erken" : "geç"} durdurdun.`)}
          {minute !== null && history.length >= 3 && (tx(
            <> Across all your tries, your inner minute is about <strong>{minute.toFixed(1)} seconds</strong> long.</>,
            <> Tüm denemelerine bakınca senin içindeki bir dakika yaklaşık <strong>{minute.toFixed(1)} saniye</strong> sürüyor.</>,
          ))}
        </p>
        {sameTarget.length > 1 && (
          <ol className="ic-history mono" aria-label={tx(`Your last ${Math.min(10, sameTarget.length)} tries`, `Son ${Math.min(10, sameTarget.length)} denemen`)}>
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
        <div className="ic-orb" aria-hidden><i /><i /><i /><img className="ic-watch ink" src={gameArt("stopwatch")} alt="" draggable={false} /></div>
        <p className="ic-say">{tx(<>Counting. Silently. Stop at exactly <strong>{target} seconds</strong>.</>, <>Sessizce say. Tam <strong>{target}. saniyede</strong> durdur.</>)}</p>
        <button ref={stopBtn} type="button" className="button button-lg ic-stop" onClick={stop}>{tx("Stop", "Durdur")}</button>
        <p className="mono ic-hint">{tx("Space or Enter also stops it. No peeking at clocks.", "Boşluk ya da Enter da durdurur. Saate bakmak yok.")}</p>
        <span className="visually-hidden" role="status">{tx("Timer running", "Sayaç çalışıyor")}</span>
      </div>
    );
  }

  return (
    <div className="ic">
      <p className="ic-say">{tx("Your target this time:", "Bu seferki hedefin:")}</p>
      <div className="ic-target-big"><strong className="mono">{target}</strong><span>{tx("seconds", "saniye")}</span></div>
      <p className="ic-steps">{tx(<>When the clock starts, count in your head. Press <b>Stop</b> (or Space) when you think {target} seconds have passed. There's no clock on screen.</>, <>Saat başlayınca içinden say. {target} saniye geçtiğini düşündüğünde <b>Durdur</b>'a (ya da boşluğa) bas. Ekranda saat yok.</>)}</p>
      <button type="button" className="button button-lg" onClick={start}>{tx("Start the clock", "Saati başlat")} <span className="arrow" aria-hidden>→</span></button>
      <p className="mono ic-hint">
        {bestErr !== null ? tx(`Your best: off by ${pct(bestErr)}`, `En iyin: %${(bestErr * 100).toFixed(1)} sapma`) : ""}
        {minute !== null && history.length >= 3 ? tx(` · Your inner minute: ${minute.toFixed(1)}s`, ` · İç dakikan: ${minute.toFixed(1)} sn`) : ""}
      </p>
    </div>
  );
}
