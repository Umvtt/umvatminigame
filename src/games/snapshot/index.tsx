import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { tx } from "../../lib/i18n";
import { play } from "../../lib/sound";
import { drawSprite, Fx, label, loadSprites, theme, useCanvas, useLoop, useRun, type Theme } from "../_kit";

loadSprites(["gull-up", "gull-down", "art:camera"]);
export const BEST_KEY = "snapshot:best";
const SHOTS = 8;

/** A bird flies past. Press the shutter when it's inside the frame, close to the middle, with its wings up. */
function Viewfinder({ onEnd }: { onEnd: (total: number, shots: number[]) => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const st = useRef({ t: 0, path: 0, dir: 1, speed: 160, y0: 0.5, amp: 0.15, freq: 1, flap: 0, x: -60, y: 0, flash: 0, frozen: 0, shots: [] as number[], last: 0, over: false });
  const [hud, setHud] = useState<number[]>([]);
  const [msg, setMsg] = useState(() => tx("Press (or Space) to take the photo: bird in the frame, near the centre, wings up.", "Fotoğrafı çekmek için bas (ya da boşluk): kuş çerçevede, ortaya yakın, kanatlar yukarıda."));

  useEffect(() => { T.current = theme(wrap.current); fx.el = canvas.current; }, [wrap]);
  const newPass = () => {
    const s = st.current;
    s.dir = Math.random() < 0.5 ? 1 : -1;
    s.x = s.dir > 0 ? -70 : size.w + 70;
    s.speed = 150 + s.shots.length * 22 + Math.random() * 40;
    s.y0 = 0.3 + Math.random() * 0.4; s.amp = 0.05 + Math.random() * (0.08 + s.shots.length * 0.015); s.freq = 1 + Math.random() * 1.5;
  };
  const shoot = () => {
    const s = st.current;
    if (s.over || s.frozen > 0 || !size.w) return;
    const fw = size.w * 0.34, fh = size.h * 0.42, cx = size.w / 2, cy = size.h / 2;
    const dx = Math.abs(s.x - cx) / (fw / 2), dy = Math.abs(s.y - cy) / (fh / 2);
    let sc = 0;
    if (dx < 1 && dy < 1) {
      const centre = Math.max(0, 1 - Math.hypot(dx, dy)) * 60;
      const wings = Math.max(0, Math.sin(s.flap)) * 40; // wings up at the top of the beat
      sc = Math.round(centre + wings);
    }
    s.shots.push(sc); setHud([...s.shots]);
    s.flash = 1; s.frozen = 1.1; play(sc > 70 ? "success" : sc > 0 ? "blip" : "thud");
    fx.text(cx, cy - fh / 2 - 18, sc ? `${sc}` : tx("missed", "kaçtı"), sc ? (T.current?.accent ?? "#888") : "#e0603a", 22);
    if (sc > 80) fx.burst(s.x, s.y, T.current?.accent ?? "#888", 18, 150);
    setMsg(sc === 0 ? tx("Out of frame.", "Çerçevenin dışında.") : sc > 80 ? tx("A keeper!", "Bu saklanır!") : tx("Not bad. Wings up and centred scores more.", "Fena değil. Kanatlar yukarıda ve ortada daha çok puan."));
    if (s.shots.length >= SHOTS) { s.over = true; window.setTimeout(() => onEnd(s.shots.reduce((a, b) => a + b, 0), s.shots), 1300); }
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); shoot(); } };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  });

  useLoop(
    (dt) => {
      fx.update(dt);
      const s = st.current;
      if (!size.w) return;
      s.flash = Math.max(0, s.flash - dt * 3);
      if (s.frozen > 0) { s.frozen -= dt; if (s.frozen <= 0 && !s.over) newPass(); return; }
      if (s.x === -60 && !s.t) newPass();
      s.t += dt; s.flap += dt * 7;
      s.x += s.dir * s.speed * dt;
      s.y = size.h * (s.y0 + s.amp * Math.sin(s.t * s.freq * 2));
      if (s.x < -90 || s.x > size.w + 90) { s.shots.push(0); setHud([...s.shots]); setMsg(tx("It got away: that counts as a miss.", "Kaçtı: ıska sayılır.")); if (s.shots.length >= SHOTS) { s.over = true; window.setTimeout(() => onEnd(s.shots.reduce((a, b) => a + b, 0), s.shots), 600); } else newPass(); }
    },
    () => {
      const c = ctx(), t = T.current, s = st.current;
      if (!c || !t || !size.w) return;
      c.clearRect(0, 0, size.w, size.h);
      c.fillStyle = t.dark ? "#131a24" : "#e6eef6"; c.fillRect(0, 0, size.w, size.h);
      drawSprite(c, Math.sin(s.flap) > 0 ? "gull-up" : "gull-down", s.x, s.y, 86, 0);
      // viewfinder
      const fw = size.w * 0.34, fh = size.h * 0.42, cx = size.w / 2, cy = size.h / 2;
      c.strokeStyle = t.fg; c.lineWidth = 3;
      const k = 18;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = cx + sx * fw / 2, y = cy + sy * fh / 2; c.beginPath(); c.moveTo(x, y - sy * k); c.lineTo(x, y); c.lineTo(x - sx * k, y); c.stroke(); }
      c.lineWidth = 1; c.beginPath(); c.moveTo(cx - 10, cy); c.lineTo(cx + 10, cy); c.moveTo(cx, cy - 10); c.lineTo(cx, cy + 10); c.stroke();
      label(c, `${s.shots.length}/${SHOTS}`, size.w - 16, 20, t.muted, 12, "right");
      if (s.flash > 0) { c.fillStyle = `rgba(255,255,255,${s.flash * 0.8})`; c.fillRect(0, 0, size.w, size.h); }
      fx.end(c, t);
    },
  );

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Photo", "Fotoğraf")} <b>{Math.min(SHOTS, hud.length + 1)}</b> / {SHOTS}</span><span>{hud.join(" · ") || "—"}</span></div>
      <div className="kit-stage" ref={wrap} onPointerDown={(e) => { e.preventDefault(); shoot(); }}><canvas ref={canvas} /></div>
      <p className="kit-note game-note mono" aria-live="polite">{msg}</p>
    </div>
  );
}

export default function Snapshot() {
  const run = useRun<number[]>("snapshot", BEST_KEY);
  if (run.end) {
    return (
      <Result
        slug="snapshot"
        eyebrow={run.end.newBest ? tx("Eight photos · new best", "Sekiz fotoğraf · yeni rekor") : tx("Eight photos", "Sekiz fotoğraf")}
        title={run.end.score >= 600 ? tx("Wildlife photographer.", "Doğa fotoğrafçısı.") : run.end.score >= 350 ? tx("A few good shots.", "Birkaç güzel kare.") : tx("Mostly sky.", "Çoğunlukla gökyüzü.")}
        stat={{ value: String(run.end.score), label: tx("points", "puan") }}
        onReplay={run.replay}
        share={tx(`Doodad · Snapshot: ${run.end.score} points.`, `Doodad · Fotoğraf: ${run.end.score} puan.`)}
      >
        <p className="lede">{tx(`Photos: ${run.end.extra?.join(", ")}. Up to 60 for the centre, 40 for wings up. Your best is ${run.end.best}.`, `Kareler: ${run.end.extra?.join(", ")}. Ortası için 60'a, kanatlar için 40'a kadar. Rekorun ${run.end.best}.`)}</p>
      </Result>
    );
  }
  return <Viewfinder key={run.key} onEnd={(total, shots) => run.finish(total, shots)} />;
}
