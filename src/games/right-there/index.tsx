import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { tx } from "../../lib/i18n";
import { markPlayed } from "../../lib/progress";
import { play } from "../../lib/sound";
import { circle, Fx, ink, label, readBest, saveBest, theme, useCanvas, useLoop, type Theme } from "../_kit";

export const BEST_KEY = "right-there:best";
const TAU = Math.PI * 2;

function Wheel({ onEnd }: { onEnd: (hits: number) => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const accent = () => T.current?.accent ?? "#888";
  const st = useRef({ a: -Math.PI / 2, speed: 1.5, dir: 1, target: 0.6, width: 0.7, hits: 0, lives: 3, flash: 0, ok: true, over: false });
  const [hits, setHits] = useState(0);
  const [lives, setLives] = useState(3);
  const [msg, setMsg] = useState(() => tx("Tap (or press Space) when the pointer is inside the mark.", "İbre işaretin içindeyken dokun (ya da boşluğa bas)."));

  useEffect(() => { T.current = theme(wrap.current); fx.el = canvas.current; }, [wrap]);

  const tap = () => {
    const s = st.current;
    if (s.over) return;
    let d = s.a - s.target; d = Math.atan2(Math.sin(d), Math.cos(d));
    const ok = Math.abs(d) < s.width / 2;
    s.flash = 1; s.ok = ok;
    if (ok) {
      s.hits++; setHits(s.hits);
      { const R = Math.min(size.w, size.h) * 0.38; const x = size.w / 2 + Math.cos(s.a) * R * 0.9, y = size.h / 2 + Math.sin(s.a) * R * 0.9; fx.burst(x, y, accent(), 14, 150); fx.text(x, y - 26, Math.abs(d) < s.width / 6 ? tx("Perfect!", "Tam!") : "+1", accent(), 16); }
      const precise = Math.abs(d) < s.width / 6;
      setMsg(precise ? tx("Dead centre!", "Tam ortası!") : tx("In.", "İçinde."));
      play(precise ? "success" : "blip");
      s.width = Math.max(0.16, s.width * 0.93);
      s.speed = Math.min(7, s.speed * 1.07);
      if (Math.random() < 0.3 && s.hits > 3) s.dir *= -1;
      s.target = Math.random() * TAU;
    } else {
      s.lives--; setLives(s.lives);
      fx.shake(0.8);
      setMsg(tx("Missed.", "Kaçtı."));
      play("thud");
      if (s.lives <= 0) { s.over = true; window.setTimeout(() => onEnd(s.hits), 800); }
    }
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); tap(); } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  useLoop(
    (dt) => {
      fx.update(dt); const s = st.current; if (s.over) return; s.a += s.speed * s.dir * dt; s.flash = Math.max(0, s.flash - dt * 3); },
    () => {
      const c = ctx(), t = T.current, s = st.current;
      if (!c || !t || !size.w) return;
      c.clearRect(0, 0, size.w, size.h);
      const cx = size.w / 2, cy = size.h / 2, R = Math.min(size.w, size.h) * 0.38;
      ink(c, t, () => circle(c, cx, cy, R), t.surface, 2.4);
      for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; c.strokeStyle = t.fg; c.lineWidth = i % 6 === 0 ? 2 : 1; c.beginPath(); c.moveTo(cx + Math.cos(a) * R * 0.88, cy + Math.sin(a) * R * 0.88); c.lineTo(cx + Math.cos(a) * R * 0.96, cy + Math.sin(a) * R * 0.96); c.stroke(); }
      // the mark
      c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, R * 0.86, s.target - s.width / 2, s.target + s.width / 2); c.closePath();
      c.fillStyle = s.flash > 0 ? (s.ok ? t.accent : "#e0603a") : t.soft; c.fill();
      c.strokeStyle = t.accent; c.lineWidth = 2; c.stroke();
      // the pointer
      c.strokeStyle = t.fg; c.lineWidth = 4; c.lineCap = "round";
      c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(s.a) * R * 0.92, cy + Math.sin(s.a) * R * 0.92); c.stroke();
      ink(c, t, () => circle(c, cx, cy, 10), t.fg);
      label(c, String(s.hits), cx, cy + R + 28, t.fg, 18, "center", 600);
      if (T.current) fx.end(c, T.current);
    },
  );

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Hits", "İsabet")} <b>{hits}</b></span><span>{"●".repeat(lives)}{"○".repeat(3 - lives)}</span></div>
      <div className="kit-stage" ref={wrap} onPointerDown={(e) => { e.preventDefault(); tap(); }}><canvas ref={canvas} /></div>
      <p className="kit-note game-note mono" aria-live="polite">{msg} {tx("The mark shrinks and the wheel speeds up; sometimes it turns back.", "İşaret küçülür, çark hızlanır; bazen ters döner.")}</p>
    </div>
  );
}

export default function RightThere() {
  const [key, setKey] = useState(0);
  const [end, setEnd] = useState<{ n: number; nb: boolean } | null>(null);
  if (end) {
    return (
      <Result
        slug="right-there"
        eyebrow={end.nb ? tx("Three misses · new best", "Üç ıska · yeni rekor") : tx("Three misses", "Üç ıska")}
        title={end.n >= 30 ? tx("Reflexes of a cat.", "Kedi refleksleri.") : end.n >= 15 ? tx("Sharp timing.", "Keskin zamanlama.") : tx("Right there… almost.", "Tam orada… neredeyse.")}
        stat={{ value: String(end.n), label: tx("hits", "isabet") }}
        onReplay={() => { setEnd(null); setKey(key + 1); }}
        share={tx(`Doodad · Right There: ${end.n} hits.`, `Doodad · Tam Orada: ${end.n} isabet.`)}
      >
        <p className="lede">{tx(`Your best is ${readBest(BEST_KEY)}.`, `Rekorun ${readBest(BEST_KEY)}.`)}</p>
      </Result>
    );
  }
  return <Wheel key={key} onEnd={(n) => { const nb = saveBest(BEST_KEY, n); markPlayed("right-there"); play(nb ? "chord" : "reveal"); setEnd({ n, nb }); }} />;
}
