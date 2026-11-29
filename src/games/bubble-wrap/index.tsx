import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { tx } from "../../lib/i18n";
import { markPlayed } from "../../lib/progress";
import { play } from "../../lib/sound";
import { circle, drawSprite, Fx, ink, label, loadSprites, readBest, saveBest, theme, useCanvas, useLoop, usePointer, type Theme } from "../_kit";

loadSprites(["bubble", "bubble-tough"]);

export const BEST_KEY = "bubble-wrap:best";
const TIME = 45;

type Bubble = { col: number; row: number; kind: "n" | "t" | "x"; hits: number; popped: number };

/** The sheet scrolls up. Pop bubbles in quick succession for a combo; tough ones need two taps; leave the red ones alone. */
function Sheet({ onEnd }: { onEnd: (score: number, best: number) => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const ptr = usePointer(wrap);
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const accent = () => T.current?.accent ?? "#888";
  const bubbles = useRef<Bubble[]>([]);
  const scroll = useRef(0);
  const rows = useRef(0);
  const clock = useRef(0);
  const combo = useRef({ n: 0, last: -9, best: 0 });
  const [score, setScore] = useState(0);
  const scoreRef = useRef(0);
  const addScore = (n: number) => { scoreRef.current = Math.max(0, scoreRef.current + n); setScore(scoreRef.current); };
  const [left, setLeft] = useState(TIME);
  const [mult, setMult] = useState(1);
  const pops = useRef<{ x: number; y: number; t: number; text: string }[]>([]);
  const done = useRef(false);
  const touched = useRef(new Set<Bubble>());

  useEffect(() => { T.current = theme(wrap.current); fx.el = canvas.current; }, [wrap]);

  const COLS = () => Math.max(5, Math.min(9, Math.floor(size.w / 72)));
  const cell = () => size.w / COLS();

  useLoop(
    (dt) => {
      fx.update(dt);
      if (!size.w || done.current) return;
      clock.current += dt;
      const speed = 24 + clock.current * 1.5;
      scroll.current += speed * dt;
      const c = cell();
      // keep the sheet filled with rows below the bottom edge
      while (rows.current * c - scroll.current < size.h + c) {
        for (let col = 0; col < COLS(); col++) {
          const r = Math.random();
          bubbles.current.push({ col, row: rows.current, kind: r < 0.08 ? "x" : r < 0.24 ? "t" : "n", hits: 0, popped: 0 });
        }
        rows.current++;
      }
      // bubbles that scroll off the top unpopped break the combo
      for (const b of bubbles.current) {
        const y = b.row * c - scroll.current + c / 2;
        if (y < -c / 2 && !b.popped && b.kind !== "x" && !touched.current.has(b)) { touched.current.add(b); combo.current.n = 0; setMult(1); }
      }
      bubbles.current = bubbles.current.filter((b) => b.row * c - scroll.current > -c * 2);
      const p = ptr.current;
      if (p.pressed) { p.pressed = false; touched.current = new Set([...touched.current].filter((b) => b.popped)); }
      if (p.down) {
        for (const b of bubbles.current) {
          if (b.popped) continue;
          const x = b.col * c + c / 2, y = b.row * c - scroll.current + c / 2;
          if (Math.hypot(p.x - x, p.y - y) > c * 0.42 || touched.current.has(b)) continue;
          touched.current.add(b);
          if (b.kind === "x") {
            b.popped = clock.current;
            combo.current.n = 0; setMult(1);
            addScore(-10);
            pops.current.push({ x, y, t: 1, text: "-10" });
            play("thud");
            continue;
          }
          b.hits++;
          if (b.kind === "t" && b.hits < 2) { play("tick"); continue; }
          b.popped = clock.current;
          const cb = combo.current;
          cb.n = clock.current - cb.last < 0.7 ? cb.n + 1 : 1;
          cb.last = clock.current;
          cb.best = Math.max(cb.best, cb.n);
          const m = Math.min(5, 1 + Math.floor(cb.n / 5));
          setMult(m);
          const pts = (b.kind === "t" ? 3 : 1) * m;
          addScore(pts);
          pops.current.push({ x, y, t: 1, text: `+${pts}` });
          fx.burst(x, y, accent(), 5, 110, 0);
          play("tap");
        }
      }
      // allow re-popping tough bubbles on a fresh press
      if (p.released) { p.released = false; touched.current = new Set([...touched.current].filter((b) => b.popped || b.kind !== "t")); }
      for (const q of pops.current) { q.t -= dt * 1.6; q.y -= 30 * dt; }
      pops.current = pops.current.filter((q) => q.t > 0);
      const l = Math.max(0, TIME - clock.current);
      setLeft(l);
      if (l <= 0) { done.current = true; window.setTimeout(() => onEnd(scoreRef.current, combo.current.best), 300); }
    },
    () => {
      const g = ctx(), t = T.current;
      if (!g || !t || !size.w) return;
      g.clearRect(0, 0, size.w, size.h);
      const c = cell();
      for (const b of bubbles.current) {
        const x = b.col * c + c / 2, y = b.row * c - scroll.current + c / 2;
        if (y < -c || y > size.h + c) continue;
        const r = c * 0.36;
        if (b.popped) {
          g.strokeStyle = t.muted; g.lineWidth = 1.2; g.beginPath();
          g.moveTo(x - r * 0.8, y); g.lineTo(x - r * 0.3, y - r * 0.3); g.lineTo(x, y + r * 0.2); g.lineTo(x + r * 0.4, y - r * 0.25); g.lineTo(x + r * 0.8, y + 0.1 * r); g.stroke();
          continue;
        }
        if (drawSprite(g, b.kind === "t" ? "bubble-tough" : "bubble", x, y, r * 2.35)) {
          if (b.kind === "x") { g.fillStyle = "rgba(224,72,60,0.45)"; g.beginPath(); circle(g, x, y, r * 0.95); g.fill(); }
          if (b.kind === "t" && b.hits) { g.strokeStyle = t.fg; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - r * 0.4, y - r * 0.2); g.lineTo(x, y + r * 0.1); g.lineTo(x + r * 0.35, y - r * 0.25); g.stroke(); }
          continue;
        }
        const fill = b.kind === "x" ? (t.dark ? "#5a1f1f" : "#f6c9c4") : t.surface;
        ink(g, t, () => circle(g, x, y, r), fill, b.kind === "t" ? 3 : 1.6);
        if (b.kind === "t" && b.hits) ink(g, t, () => circle(g, x, y, r * 0.6), null, 1.2);
        g.fillStyle = "#fff"; g.globalAlpha = 0.7; g.beginPath(); g.ellipse(x - r * 0.35, y - r * 0.4, r * 0.25, r * 0.15, -0.5, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
      }
      for (const q of pops.current) { g.globalAlpha = Math.max(0, q.t); label(g, q.text, q.x, q.y, q.text.startsWith("-") ? "#e0603a" : t.accent, 14, "center", 600); }
      g.globalAlpha = 1;
      if (T.current) fx.end(g, T.current);
    },
  );

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Score", "Puan")} <b>{score}</b> {mult > 1 ? `×${mult}` : ""}</span><span>{Math.ceil(left)}{tx("s", " sn")}</span></div>
      <div className="kit-stage" ref={wrap}><canvas ref={canvas} /></div>
      <p className="kit-note game-note mono">{tx("Tap or drag across bubbles. Quick pops build a combo. Thick ones need two taps. Leave the red ones.", "Baloncuklara dokun ya da üstlerinden sürükle. Hızlı patlatmak kombo yapar. Kalın olanlar iki dokunuş ister. Kırmızılara dokunma.")}</p>
    </div>
  );
}

export default function BubbleWrap() {
  const [key, setKey] = useState(0);
  const [end, setEnd] = useState<{ s: number; combo: number; nb: boolean } | null>(null);
  if (end) {
    return (
      <Result
        slug="bubble-wrap"
        eyebrow={end.nb ? tx("Time's up · new best", "Süre bitti · yeni rekor") : tx("Time's up", "Süre bitti")}
        title={end.s >= 400 ? tx("Pop virtuoso.", "Patlatma ustası.") : end.s >= 180 ? tx("Very satisfying.", "Çok tatmin edici.") : tx("Pop, pop.", "Pat, pat.")}
        stat={{ value: String(end.s), label: tx(`longest combo ${end.combo}`, `en uzun kombo ${end.combo}`) }}
        onReplay={() => { setEnd(null); setKey(key + 1); }}
        share={tx(`Doodad · Bubble Wrap: ${end.s} points.`, `Doodad · Patpat: ${end.s} puan.`)}
      >
        <p className="lede">{tx(`Your best is ${readBest(BEST_KEY)}. Every five quick pops adds to the multiplier, up to ×5.`, `Rekorun ${readBest(BEST_KEY)}. Her beş hızlı patlatma çarpanı artırır, en fazla ×5.`)}</p>
      </Result>
    );
  }
  return <Sheet key={key} onEnd={(s, combo) => { const nb = saveBest(BEST_KEY, s); markPlayed("bubble-wrap"); play(nb ? "chord" : "reveal"); setEnd({ s, combo, nb }); }} />;
}
