import { useEffect, useRef, useState } from "react";

const KEY = "leave-it-alone:grown";
const SETTLE_MS = 2500; // after a disturbance, growth pauses this long
const GRACE_MS = 1500; // ignore the movement that brought you here

/** Seconds of undisturbed time needed for each stage. */
const STAGES: [number, string][] = [
  [0, "A seed"],
  [20, "A sprout"],
  [60, "A seedling"],
  [150, "A young plant"],
  [300, "Budding"],
  [480, "Flowering"],
  [720, "In full bloom"],
];
const HUSH = ["Shh.", "It flinched.", "Hands off.", "It was almost asleep.", "Patience.", "Too much.", "It felt that.", "Stillness, please."];

const load = () => {
  try { return Math.max(0, Number(localStorage.getItem(KEY)) || 0); } catch { return 0; }
};
const save = (v: number) => {
  try { localStorage.setItem(KEY, String(Math.round(v))); } catch { /* storage blocked */ }
};
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** The plant, drawn from how long it has grown. */
function Plant({ g }: { g: number }) {
  const stem = 8 + clamp01(g / 480) * 150; // stem height in px
  const top = 196 - stem;
  const sway = `M100 196 C100 ${196 - stem * 0.35} ${96 + Math.min(8, g / 40)} ${196 - stem * 0.7} 100 ${top}`;
  // first leaf at 40s, then another every minute or so, up to six
  const pairs = g < 40 ? 0 : Math.min(6, Math.floor((g - 40) / 65) + 1);
  const bud = clamp01((g - 300) / 180);
  const bloom = clamp01((g - 480) / 240);

  return (
    <svg className="plant" viewBox="0 0 200 260" aria-hidden>
      {/* pot */}
      <path className="pot" d="M62 200 H138 L130 248 H70 Z" />
      <path className="pot" d="M58 200 H142" />
      <path className="soil" d="M66 204 Q100 198 134 204" />
      {g < 20 ? (
        <ellipse className="seed" cx="100" cy="197" rx={4 + g / 10} ry={3 + g / 14} />
      ) : (
        <g className="plant-body">
          <path className="stem" d={sway} />
          {Array.from({ length: pairs }, (_, i) => {
            const y = 190 - (i + 1) * (stem / 7.5);
            const s = 0.55 + clamp01((g - 40 - i * 60) / 160) * 0.7 - i * 0.04;
            const side = i % 2 ? 1 : -1;
            return (
              <path
                key={i}
                className="leaf"
                transform={`translate(100 ${y}) scale(${side * s} ${s})`}
                d="M0 0 C8 -2 22 -10 26 -22 C12 -22 2 -12 0 0 Z"
              />
            );
          })}
          {g < 100 && <path className="leaf" transform={`translate(100 ${top + 4}) scale(${Math.min(1, 0.4 + g / 120)})`} d="M0 0 C-6 -4 -12 -12 -10 -18 C-4 -14 0 -8 0 0 Z" />}
          {bud > 0 && bloom === 0 && <ellipse className="bud" cx="100" cy={top - 4} rx={3 + bud * 5} ry={4 + bud * 8} />}
          {bloom > 0 && (
            <g transform={`translate(100 ${top - 6})`}>
              {Array.from({ length: 7 }, (_, i) => (
                <ellipse
                  key={i}
                  className="petal"
                  rx={4 + bloom * 5}
                  ry={8 + bloom * 12}
                  transform={`rotate(${(i * 360) / 7}) translate(0 ${-(6 + bloom * 12)})`}
                />
              ))}
              <circle className="pistil" r={4 + bloom * 3} />
            </g>
          )}
          {g >= 720 && Array.from({ length: 3 }, (_, i) => <ellipse key={i} className="falling" style={{ animationDelay: `${i * 2.3}s` }} cx={92 + i * 9} cy={top} rx="3" ry="6" />)}
        </g>
      )}
    </svg>
  );
}

export default function LeaveItAlone() {
  const [grown, setGrown] = useState(load);
  const [streak, setStreak] = useState(0);
  const [touches, setTouches] = useState(0);
  const [hush, setHush] = useState<string | null>("Okay. Now leave it alone.");
  const [shiver, setShiver] = useState(0);
  const [visible, setVisible] = useState(true);
  const [confirmReset, setConfirmReset] = useState(false);
  const settledAt = useRef(performance.now() + GRACE_MS);
  const mountedAt = useRef(performance.now());
  const grownRef = useRef(grown);
  grownRef.current = grown;

  useEffect(() => {
    let lastHush = 0;
    const disturb = () => {
      const now = performance.now();
      if (now - mountedAt.current < GRACE_MS) return;
      settledAt.current = now + SETTLE_MS;
      setStreak(0);
      if (now - lastHush > 900) {
        lastHush = now;
        setTouches((t) => t + 1);
        setHush(HUSH[Math.floor(Math.random() * HUSH.length)]);
        setShiver((s) => s + 1);
      }
    };
    const events = ["pointermove", "pointerdown", "keydown", "wheel", "scroll", "touchstart"] as const;
    for (const ev of events) window.addEventListener(ev, disturb, { passive: true });
    const onVis = () => setVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVis);

    const id = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      if (performance.now() < settledAt.current) return;
      setGrown((g) => g + 0.25);
      setStreak((s) => s + 0.25);
      setHush(null);
    }, 250);
    const persist = window.setInterval(() => save(grownRef.current), 2000);
    const onLeave = () => save(grownRef.current);
    window.addEventListener("pagehide", onLeave);

    return () => {
      for (const ev of events) window.removeEventListener(ev, disturb);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pagehide", onLeave);
      window.clearInterval(id);
      window.clearInterval(persist);
      save(grownRef.current);
    };
  }, []);

  const stageIdx = STAGES.reduce((idx, [t], i) => (grown >= t ? i : idx), 0);
  const [, stageName] = STAGES[stageIdx];
  const next = STAGES[stageIdx + 1];
  const progress = next ? (grown - STAGES[stageIdx][0]) / (next[0] - STAGES[stageIdx][0]) : 1;
  const calm = !hush && visible;

  const reset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      window.setTimeout(() => setConfirmReset(false), 3000);
      return;
    }
    setGrown(0);
    save(0);
    setConfirmReset(false);
    setHush("Fresh soil. Start again.");
  };

  return (
    <div className="lia">
      <div className={`lia-stage ${calm ? "is-calm" : ""}`}>
        <div key={shiver} className={shiver ? "lia-shiver" : ""}>
          <Plant g={grown} />
        </div>
        <p className="lia-status" aria-live="polite">
          {!visible ? "It grows only while you keep it company." : hush ?? "Growing."}
        </p>
      </div>

      <div className="lia-meta">
        <div className="lia-stage-name">
          <span className="mono">Stage {stageIdx + 1} of {STAGES.length}</span>
          <strong>{stageName}</strong>
        </div>
        <div className="lia-progress" aria-hidden><i style={{ transform: `scaleX(${progress})` }} /></div>
        <p className="lia-next mono">
          {next ? <>Next: {next[1].toLowerCase()} in {clock(Math.max(0, next[0] - grown))} of stillness</> : "Nothing left to grow. Enjoy it."}
        </p>
        <dl className="lia-stats mono">
          <div><dt>Still for</dt><dd>{clock(streak)}</dd></div>
          <div><dt>Total stillness</dt><dd>{clock(grown)}</dd></div>
          <div><dt>Disturbances</dt><dd>{touches}</dd></div>
        </dl>
        <button type="button" className="button button-ghost button-sm" onClick={reset}>
          {confirmReset ? "Click again to uproot it" : "Start over"}
        </button>
      </div>
    </div>
  );
}
