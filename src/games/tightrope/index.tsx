import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { formatSeconds } from "../../lib/format";
import { tx } from "../../lib/i18n";
import { play } from "../../lib/sound";
import { Fx, ink, label, theme, useCanvas, useLoop, useOnStart, usePointer, useRun, type Theme } from "../_kit";

export const BEST_KEY = "tightrope:best";
const ROPES = 3, FALL_COST = 5;

/** The walker crosses on their own; you keep them upright. Press on the left or right half (or the arrow keys) to lean the pole that way. */
function Rope({ rope, onDone }: { rope: number; onDone: (falls: number) => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const ptr = usePointer(wrap);
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const st = useRef({ d: 0, th: 0, w: 0, falls: 0, t: 0, gust: 0, gustT: 3, done: false, fallT: 0, step: 0 });
  const keys = useRef({ l: false, r: false });
  const [hud, setHud] = useState({ d: 0, falls: 0 });
  const len = 1 + rope * 0.4;

  useEffect(() => {
    T.current = theme(wrap.current); fx.el = canvas.current;
    const k = (v: boolean) => (e: KeyboardEvent) => { if (e.key === "ArrowLeft") { keys.current.l = v; e.preventDefault(); } if (e.key === "ArrowRight") { keys.current.r = v; e.preventDefault(); } };
    const a = k(true), b = k(false);
    window.addEventListener("keydown", a); window.addEventListener("keyup", b);
    return () => { window.removeEventListener("keydown", a); window.removeEventListener("keyup", b); };
  }, [wrap]);

  useLoop(
    (dt) => {
      fx.update(dt);
      const s = st.current;
      if (!size.w || s.done) return;
      if (s.fallT > 0) { s.fallT -= dt; if (s.fallT <= 0) { s.th = 0; s.w = 0; } return; }
      s.t += dt; s.step += dt * 5;
      s.d += dt * 0.06 / len;
      s.gustT -= dt;
      if (s.gustT <= 0) { s.gust = (Math.random() - 0.5) * (0.6 + rope * 0.4); s.gustT = 1.5 + Math.random() * 2; }
      const p = ptr.current;
      let lean = 0;
      if (p.down) lean = p.x < size.w / 2 ? -1 : 1;
      if (keys.current.l) lean = -1;
      if (keys.current.r) lean = 1;
      const ease = Math.min(1, 0.4 + s.t / 4);
      s.w += (2.6 * ease * Math.sin(s.th) + s.gust * ease - lean * 2.2 - s.w * 0.8) * dt;
      s.th += s.w * dt;
      if (Math.abs(s.th) > 0.95) { s.falls++; s.fallT = 1.2; s.d = Math.max(0, s.d - 0.1); play("thud"); fx.shake(1); fx.text(size.w / 2, size.h * 0.3, tx("Whoa! Back a bit.", "Hop! Biraz geri."), "#e0603a", 18); }
      if (s.d >= 1) { s.done = true; play("success"); fx.burst(size.w - 60, size.h * 0.4, T.current?.accent ?? "#888", 24, 180); window.setTimeout(() => onDone(s.falls), 900); }
      setHud({ d: s.d, falls: s.falls });
    },
    () => {
      const c = ctx(), t = T.current, s = st.current;
      if (!c || !t || !size.w) return;
      c.fillStyle = t.dark ? "#141a24" : "#e8eef6"; c.fillRect(0, 0, size.w, size.h);
      const ry = size.h * 0.62, x0 = 50, x1 = size.w - 50;
      ink(c, t, () => c.rect(-4, ry, 60, size.h - ry + 4), t.dark ? "#2a2d33" : "#d8d2c4");
      ink(c, t, () => c.rect(size.w - 56, ry, 60, size.h - ry + 4), t.dark ? "#2a2d33" : "#d8d2c4");
      c.strokeStyle = t.fg; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, ry); c.quadraticCurveTo((x0 + x1) / 2, ry + 18, x1, ry); c.stroke();
      const x = x0 + (x1 - x0) * Math.min(1, s.d), y = ry + Math.sin(Math.PI * s.d) * 16;
      c.save(); c.translate(x, y); c.rotate(s.th + (s.fallT > 0 ? (1.2 - s.fallT) * 2 * Math.sign(s.th) : 0));
      // the walker with a long pole
      c.strokeStyle = t.fg; c.lineWidth = 3; c.lineCap = "round";
      c.beginPath(); c.moveTo(0, 0); c.lineTo(-6, -38 + Math.sin(s.step) * 2); c.moveTo(0, 0); c.lineTo(6, -38 - Math.sin(s.step) * 2); c.stroke();
      ink(c, t, () => c.roundRect(-11, -78, 22, 42, 8), t.accent);
      ink(c, t, () => { c.arc(0, -90, 11, 0, Math.PI * 2); }, "#f1d3b8");
      c.strokeStyle = "#8a5a30"; c.lineWidth = 4; c.beginPath(); c.moveTo(-90, -60); c.lineTo(90, -60); c.stroke();
      c.restore();
      if (Math.abs(s.gust) > 0.3) label(c, s.gust > 0 ? tx("gust →", "rüzgâr →") : tx("← gust", "← rüzgâr"), size.w / 2, 26, t.muted, 13);
      // balance dial
      c.strokeStyle = t.line; c.lineWidth = 6; c.beginPath(); c.arc(size.w / 2, size.h - 26, 40, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
      c.strokeStyle = Math.abs(s.th) > 0.6 ? "#e0603a" : t.accent; c.lineWidth = 3; c.beginPath(); c.moveTo(size.w / 2, size.h - 26); c.lineTo(size.w / 2 + Math.sin(s.th) * 40, size.h - 26 - Math.cos(s.th) * 40); c.stroke();
      fx.end(c, t);
    },
  );

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Rope", "İp")} <b>{rope + 1}</b> / {ROPES} · {Math.round(hud.d * 100)}%</span><span>{tx(`Wobbles ${hud.falls}`, `Sendeleme ${hud.falls}`)}</span></div>
      <div className="kit-stage" ref={wrap}><canvas ref={canvas} /></div>
      <p className="kit-note game-note mono">{tx("The walker leans: press on the side it's leaning towards to push it back (left or right half, or arrow keys). Watch the dial and the gusts.", "Cambaz yana yatar: geri itmek için yattığı taraftaki yarıya bas (sol ya da sağ, veya ok tuşları). Göstergeye ve rüzgâra dikkat.")}</p>
    </div>
  );
}

export default function Tightrope() {
  const run = useRun<number>("tightrope", BEST_KEY, false);
  const [rope, setRope] = useState(0);
  const [falls, setFalls] = useState(0);
  const [start, setStart] = useState(() => performance.now());
  useOnStart(() => setStart(performance.now()));
  if (run.end) {
    return (
      <Result
        slug="tightrope"
        eyebrow={run.end.newBest ? tx("Three ropes · new best", "Üç ip · yeni rekor") : tx("Three ropes", "Üç ip")}
        title={run.end.extra === 0 ? tx("Not a single wobble.", "Bir kez bile sendelemedin.") : tx("Across the rooftops.", "Çatılardan geçtin.")}
        stat={{ value: formatSeconds(run.end.score), label: tx(`incl. ${run.end.extra} wobbles`, `${run.end.extra} sendeleme dahil`) }}
        onReplay={() => { setRope(0); setFalls(0); setStart(performance.now()); run.replay(); }}
        share={tx(`Doodad · Tightrope: three ropes in ${formatSeconds(run.end.score)}.`, `Doodad · İp Cambazı: üç ip ${formatSeconds(run.end.score)} içinde.`)}
      >
        <p className="lede">{tx(`Your best is ${formatSeconds(run.end.best)}. Each wobble costs ${FALL_COST} seconds and a step back.`, `Rekorun ${formatSeconds(run.end.best)}. Her sendeleme ${FALL_COST} saniye ve bir adım geri demek.`)}</p>
      </Result>
    );
  }
  return <Rope key={`${run.key}-${rope}`} rope={rope} onDone={(n) => { const all = falls + n; if (rope + 1 < ROPES) { setFalls(all); setRope(rope + 1); } else run.finish(+((performance.now() - start) / 1000 + all * FALL_COST).toFixed(1), all); }} />;
}
