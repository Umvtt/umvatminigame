import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { tx } from "../../lib/i18n";
import { markPlayed } from "../../lib/progress";
import { play } from "../../lib/sound";
import { drawSprite, Fx, ink, label, loadSprites, readBest, saveBest, theme, useCanvas, useLoop, type Theme } from "../_kit";

loadSprites(["stone-flat", "stone-lumpy", "stone-round"]);

export const BEST_KEY = "skip-a-stone:best";
const THROWS = 5;

type Stone = { id: string; en: string; tr: string; limit: number; keep: number; rx: number; ry: number };
const STONES: Stone[] = [
  { id: "flat", en: "Flat", tr: "Yassı", limit: 0.55, keep: 0.86, rx: 13, ry: 4 },
  { id: "mid", en: "Lumpy", tr: "Yamuk", limit: 0.42, keep: 0.8, rx: 11, ry: 6 },
  { id: "round", en: "Round", tr: "Yuvarlak", limit: 0.31, keep: 0.72, rx: 8, ry: 8 },
];

type Phase = "pick" | "angle" | "power" | "fly" | "result";

function Lake({ onThrow, throwNo }: { onThrow: (skips: number) => void; throwNo: number }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const accent = () => T.current?.accent ?? "#888";
  const [phase, setPhase] = useState<Phase>("pick");
  const [stone, setStone] = useState<Stone>(STONES[0]);
  const meter = useRef(0);
  const angle = useRef(0);
  const power = useRef(0);
  const s = useRef({ x: 0, y: 0, vx: 0, vy: 0, skips: 0, sunk: false, spin: 0 });
  const ripples = useRef<{ x: number; t: number }[]>([]);
  const [skips, setSkips] = useState(0);
  const clock = useRef(0);

  useEffect(() => { T.current = theme(wrap.current); fx.el = canvas.current; }, [wrap]);

  const press = () => {
    if (phase === "angle") { angle.current = meter.current; setPhase("power"); play("tick"); }
    else if (phase === "power") {
      power.current = meter.current;
      const a = angle.current * 0.8; // 0..0.8 rad downwards
      const v = 320 + power.current * 620;
      s.current = { x: 70, y: size.h * 0.52 - 45, vx: v * Math.cos(a), vy: v * Math.sin(a), skips: 0, sunk: false, spin: 0 };
      setPhase("fly"); play("whoosh");
    }
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); press(); } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  useLoop(
    (dt) => {
      fx.update(dt);
      clock.current += dt;
      if (phase === "angle" || phase === "power") meter.current = 0.5 - 0.5 * Math.cos(clock.current * (phase === "angle" ? 2.6 : 3.4));
      for (const r of ripples.current) r.t += dt;
      ripples.current = ripples.current.filter((r) => r.t < 2.5);
      if (phase !== "fly") return;
      const st = s.current, water = size.h * 0.52;
      if (st.sunk) { st.y += 40 * dt; st.vx *= 0.9; st.x += st.vx * dt; if (st.y > water + 40) { setPhase("result"); window.setTimeout(() => onThrow(st.skips), 1100); } return; }
      st.vy += 900 * dt;
      st.x += st.vx * dt; st.y += st.vy * dt; st.spin += dt * 20;
      if (st.y >= water && st.vy > 0) {
        const inc = Math.atan2(st.vy, st.vx);
        ripples.current.push({ x: st.x, t: 0 });
        if (inc < stone.limit && st.vx > 90) {
          st.skips++; setSkips(st.skips);
          fx.burst(st.x, water, "#a9cdf2", 10, 130); fx.text(st.x, water - 30, String(st.skips), accent(), 16);
          st.y = water; st.vy = -st.vy * 0.55; st.vx *= stone.keep;
          play("tap");
        } else { st.sunk = true; play("thud"); fx.burst(st.x, water, "#a9cdf2", 18, 160); }
      }
      if (st.x > size.w + 40) { st.sunk = true; st.y = water; }
    },
    () => {
      const c = ctx(), t = T.current;
      if (!c || !t || !size.w) return;
      c.clearRect(0, 0, size.w, size.h);
      const water = size.h * 0.52;
      // far hills and water
      c.fillStyle = t.dark ? "#1a1f26" : "#e4e2da"; c.beginPath(); c.moveTo(0, water);
      for (let x = 0; x <= size.w; x += 20) c.lineTo(x, water - 30 - Math.sin(x / 90) * 16 - Math.sin(x / 37) * 6);
      c.lineTo(size.w, water); c.fill();
      c.fillStyle = t.dark ? "#14283a" : "#cfe3f2"; c.fillRect(0, water, size.w, size.h - water);
      c.strokeStyle = t.fg; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, water); c.lineTo(size.w, water); c.stroke();
      for (const r of ripples.current) {
        c.globalAlpha = Math.max(0, 1 - r.t / 2.5); c.strokeStyle = t.fg; c.lineWidth = 1.2;
        c.beginPath(); c.ellipse(r.x, water + 3, 8 + r.t * 30, 2 + r.t * 6, 0, 0, Math.PI * 2); c.stroke();
      }
      c.globalAlpha = 1;
      // shore and thrower's hand
      ink(c, t, () => { c.moveTo(-4, water - 50); c.lineTo(80, water - 50); c.lineTo(100, water + 6); c.lineTo(-4, water + 6); c.closePath(); }, t.dark ? "#2a2d33" : "#d8d2c4");
      const st = s.current;
      if (phase === "fly" || phase === "result") {
        c.save(); c.translate(st.x, st.y); c.rotate(Math.sin(st.spin) * 0.1);
        if (!drawSprite(c, `stone-${stone.id === "mid" ? "lumpy" : stone.id}`, 0, 0, stone.rx * 2.6)) ink(c, t, () => c.ellipse(0, 0, stone.rx, stone.ry, 0, 0, Math.PI * 2), t.dark ? "#6b7078" : "#a4a8ae");
        c.restore();
      } else {
        if (!drawSprite(c, `stone-${stone.id === "mid" ? "lumpy" : stone.id}`, 70, water - 45, stone.rx * 2.6, phase === "power" ? angle.current * 0.8 : 0)) ink(c, t, () => c.ellipse(70, water - 45, stone.rx, stone.ry, -(phase === "power" ? angle.current * 0.8 : 0), 0, Math.PI * 2), t.dark ? "#6b7078" : "#a4a8ae");
      }
      // meters
      if (phase === "angle" || phase === "power") {
        const val = phase === "angle" ? meter.current : meter.current;
        const x = 40, y = 30, w = Math.min(320, size.w - 80);
        ink(c, t, () => c.roundRect(x, y, w, 16, 8), t.surface, 1.4);
        if (phase === "angle") { c.fillStyle = t.soft; c.fillRect(x + w * 0.18, y + 1, w * 0.22, 14); }
        c.fillStyle = t.accent; c.fillRect(x + val * w - 2, y - 4, 4, 24);
        label(c, phase === "angle" ? tx("angle: aim for the shaded zone", "açı: gölgeli bölgeyi hedefle") : tx("power", "güç"), x, y + 32, t.muted, 11, "left");
      }
      if (phase === "fly" || phase === "result") label(c, `${st.skips}`, size.w - 20, 30, t.fg, 22, "right", 600);
      if (T.current) fx.end(c, T.current);
    },
  );

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Throw", "Atış")} <b>{throwNo + 1}</b> / {THROWS}</span><span>{tx("Skips", "Sekme")} <b>{skips}</b></span></div>
      <div className="kit-stage" ref={wrap} onPointerDown={(e) => { e.preventDefault(); press(); }}><canvas ref={canvas} /></div>
      {phase === "pick" ? (
        <div className="kit-row">
          {STONES.map((st) => (
            <button key={st.id} type="button" className={`button ${stone.id === st.id ? "" : "button-ghost"}`} onClick={() => { setStone(st); }}>{tx(st.en, st.tr)}</button>
          ))}
          <button type="button" className="button" onClick={() => { setPhase("angle"); clock.current = 0; play("tap"); }}>{tx("Throw", "At")} <span className="arrow" aria-hidden>→</span></button>
        </div>
      ) : (
        <p className="kit-note game-note mono">{phase === "angle" ? tx("Tap to set the angle. Low and flat skips best.", "Açıyı seçmek için dokun. Alçak ve düz en iyi seker.") : phase === "power" ? tx("Tap to set the power.", "Gücü seçmek için dokun.") : tx("Watch it go.", "İzle.")}</p>
      )}
    </div>
  );
}

export default function SkipAStone() {
  const [n, setN] = useState(0);
  const [all, setAll] = useState<number[]>([]);
  const [end, setEnd] = useState<{ best: number; total: number; nb: boolean } | null>(null);
  if (end) {
    return (
      <Result
        slug="skip-a-stone"
        eyebrow={end.nb ? tx("Five throws · new best", "Beş atış · yeni rekor") : tx("Five throws", "Beş atış")}
        title={end.best >= 10 ? tx("Across the whole lake.", "Gölün öbür ucuna.") : end.best >= 5 ? tx("A proper skipper.", "Gerçek bir sektirici.") : tx("Plop.", "Cup.")}
        stat={{ value: String(end.best), label: tx(`best throw · ${end.total} in total`, `en iyi atış · toplam ${end.total}`) }}
        onReplay={() => { setEnd(null); setN(0); setAll([]); }}
        share={tx(`Doodad · Skip a Stone: ${end.best} skips in one throw.`, `Doodad · Taş Sektir: tek atışta ${end.best} sekme.`)}
      >
        <p className="lede">{tx(`Throws: ${all.join(", ")}. Your record is ${readBest(BEST_KEY)}. Flat stones forgive steeper angles.`, `Atışlar: ${all.join(", ")}. Rekorun ${readBest(BEST_KEY)}. Yassı taşlar daha dik açıları affeder.`)}</p>
      </Result>
    );
  }
  return (
    <Lake
      key={n}
      throwNo={n}
      onThrow={(k) => {
        const next = [...all, k];
        setAll(next);
        if (n + 1 < THROWS) { setN(n + 1); return; }
        const best = Math.max(...next);
        const nb = saveBest(BEST_KEY, best);
        markPlayed("skip-a-stone");
        play(nb ? "chord" : "reveal");
        setEnd({ best, total: next.reduce((a, b) => a + b, 0), nb });
      }}
    />
  );
}
