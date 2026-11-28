import { useCallback, useEffect, useRef, useState } from "react";
import { useLocalStorage } from "../../hooks/useLocalStorage";

/** What the page says while you hold, by second. Later lines replace earlier ones. */
const LINES: [number, string][] = [
  [0, "Good. Now keep holding."],
  [3, "Nice. You can stop now."],
  [6, "Seriously. Nothing else happens."],
  [10, "Your thumb must be getting tired."],
  [15, "Wouldn't you rather be doing something else?"],
  [21, "Let go and I'll tell you a secret."],
  [27, "Okay, the secret: there is no secret."],
  [33, "What if the button doesn't want to be held?"],
  [40, "Consider: letting go is also a kind of strength."],
  [48, "This is the part where most people stop."],
  [56, "It's trying to get away. Look at it."],
  [66, "Release now and receive one (1) imaginary star. ★"],
  [78, "Fine. Keep your imaginary star."],
  [88, "I'm going to count down from ten."],
  ...Array.from({ length: 11 }, (_, i) => [90 + i, i < 10 ? `${10 - i}…` : "…zero. Oh. You're still here."] as [number, string]),
  [106, "Okay. Respect."],
  [125, "Two minutes. That's a long time to want nothing."],
  [150, "Do you have somewhere to be?"],
  [180, "Three minutes. That's longer than a lot of pop songs."],
  [215, "Are you even still there? Hold to confirm. (You are.)"],
  [250, "At this point the button is holding you."],
  [300, "Five minutes. You win. There is nothing more. Truly."],
  [330, "…except this sentence."],
  [360, "And this one. Sorry."],
  [420, "Seven minutes. Go stretch. After you let go."],
];

/** Interruptions that slide in at certain times. None of them are real. */
const TOASTS: { at: number; until: number; title: string; body: string }[] = [
  { at: 16, until: 22, title: "1 new message", body: "“hey are you free right now?”" },
  { at: 42, until: 48, title: "Battery low", body: "2% remaining. Probably." },
  { at: 70, until: 76, title: "Update available", body: "Release the button to install." },
  { at: 140, until: 147, title: "Reminder", body: "Drink some water. Requires both hands." },
  { at: 200, until: 207, title: "Someone is at the door", body: "Or not. Hard to say without letting go." },
];

const RANKS: [number, string][] = [
  [0, "Gave in immediately"],
  [5, "Easily tempted"],
  [15, "Moderately stubborn"],
  [30, "Remarkably stubborn"],
  [60, "Unbudgeable"],
  [120, "Geological"],
  [300, "A legend, frankly"],
];

const fmt = (s: number) => {
  if (s < 60) return `${s.toFixed(1)}s`;
  const m = Math.floor(s / 60);
  return `${m}:${(s - m * 60).toFixed(1).padStart(4, "0")}`;
};
const rankOf = (s: number) => [...RANKS].reverse().find(([t]) => s >= t)![1];
const lineAt = (s: number) => [...LINES].reverse().find(([t]) => s >= t)![1];

export default function DontLetGo() {
  const [best, setBest] = useLocalStorage("dont-let-go:best", 0);
  const [phase, setPhase] = useState<"idle" | "holding" | "done">("idle");
  const [elapsed, setElapsed] = useState(0);
  const [beatBest, setBeatBest] = useState(false);
  const startAt = useRef(0);
  const raf = useRef(0);
  const holding = useRef(false);

  const tick = useCallback(() => {
    setElapsed((performance.now() - startAt.current) / 1000);
    raf.current = requestAnimationFrame(tick);
  }, []);

  const start = useCallback(() => {
    if (holding.current) return;
    holding.current = true;
    startAt.current = performance.now();
    setElapsed(0);
    setBeatBest(false);
    setPhase("holding");
    raf.current = requestAnimationFrame(tick);
  }, [tick]);

  const stop = useCallback(() => {
    if (!holding.current) return;
    holding.current = false;
    cancelAnimationFrame(raf.current);
    const s = (performance.now() - startAt.current) / 1000;
    setElapsed(s);
    setPhase("done");
    if (s > best) {
      setBest(s);
      setBeatBest(true);
    }
  }, [best, setBest]);

  // switching tabs or windows counts as letting go
  useEffect(() => {
    const onHide = () => stop();
    const onVis = () => document.visibilityState === "hidden" && stop();
    window.addEventListener("blur", onHide);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("blur", onHide);
      document.removeEventListener("visibilitychange", onVis);
      cancelAnimationFrame(raf.current);
    };
  }, [stop]);

  const isHolding = phase === "holding";
  const toast = isHolding ? TOASTS.find((t) => elapsed >= t.at && elapsed < t.until) : undefined;
  // after ~55s the button starts trying to wander off (you keep holding it anyway)
  const restless = isHolding && elapsed > 55;
  const drift = restless
    ? { transform: `translate(${(Math.sin(elapsed * 1.3) * 10).toFixed(1)}px, ${(Math.cos(elapsed * 0.9) * 6).toFixed(1)}px) scale(${(0.97 + Math.sin(elapsed * 2.1) * 0.02).toFixed(3)})` }
    : undefined;
  const minuteProgress = (elapsed % 60) / 60;

  let message: string;
  if (phase === "idle") message = "Press and hold. Mouse, finger, or the space bar.";
  else if (isHolding) message = lineAt(elapsed);
  else message = beatBest && best > 1 ? "A new personal best." : elapsed < 1 ? "That wasn't really holding." : "You let go.";

  return (
    <div className="dlg">
      <div className="dlg-time mono" aria-live="off">{fmt(elapsed)}</div>
      <p key={message} className="dlg-line" aria-live="polite">{message}</p>

      <div className="dlg-pad">
        <svg className="dlg-ring" viewBox="0 0 220 220" aria-hidden>
          <circle cx="110" cy="110" r="104" className="dlg-ring-track" />
          <circle
            cx="110" cy="110" r="104" className="dlg-ring-fill"
            pathLength={1} style={{ strokeDashoffset: isHolding ? 1 - minuteProgress : 1 }}
          />
        </svg>
        <button
          type="button"
          className={`dlg-button ${isHolding ? "is-holding" : ""}`}
          style={drift}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); start(); }}
          onPointerUp={stop}
          onPointerCancel={stop}
          onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); start(); } }}
          onKeyUp={(e) => { if (e.key === " " || e.key === "Enter") stop(); }}
          onContextMenu={(e) => e.preventDefault()}
          aria-pressed={isHolding}
        >
          {isHolding ? "Holding" : phase === "done" ? "Hold again" : "Hold"}
        </button>
      </div>

      <div className="dlg-foot mono">
        {phase === "done" ? (
          <span className="dlg-rank">{rankOf(elapsed)}</span>
        ) : (
          <span>{isHolding ? "Don't let go." : " "}</span>
        )}
        <span>Best {best > 0 ? fmt(best) : "—"}</span>
      </div>

      {toast && (
        <div key={toast.title} className="dlg-toast" role="status">
          <strong>{toast.title}</strong>
          <span>{toast.body}</span>
        </div>
      )}
    </div>
  );
}
