import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { tx } from "../../lib/i18n";
import { play } from "../../lib/sound";
import { drawSprite, Fx, label, loadSprites, rand, theme, useCanvas, useLoop, usePointer, useRun, type Theme } from "../_kit";

loadSprites(["shiptop", "rock", "art:lighthouse"]);
export const BEST_KEY = "lighthouse:best";

type Ship = { x: number; y: number; a: number; lit: number; gone: boolean };

/** Point the beam: ships in the light steer for the harbour, ships in the dark drift. Three wrecks and it's over. */
function Night({ onEnd }: { onEnd: (saved: number) => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const ptr = usePointer(wrap);
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const ships = useRef<Ship[]>([]);
  const rocks = useRef<{ x: number; y: number; r: number }[]>([]);
  const beam = useRef(-Math.PI / 2);
  const clock = useRef(0);
  const next = useRef(1.5);
  const [saved, setSaved] = useState(0);
  const [lost, setLost] = useState(0);
  const savedRef = useRef(0), lostRef = useRef(0), over = useRef(false);

  useEffect(() => { T.current = theme(wrap.current); fx.el = canvas.current; }, [wrap]);
  const lh = () => ({ x: size.w / 2, y: size.h - 30 });
  const gate = () => ({ x: size.w / 2, y: size.h - 70, w: 90 });

  useLoop(
    (dt) => {
      fx.update(dt);
      if (!size.w || over.current) return;
      if (!rocks.current.length) {
        const g = gate();
        rocks.current = [
          ...Array.from({ length: 6 }, (_, i) => ({ x: g.x - g.w / 2 - 30 - i * 60, y: g.y - 10 + (i % 2) * 14, r: 22 })),
          ...Array.from({ length: 6 }, (_, i) => ({ x: g.x + g.w / 2 + 30 + i * 60, y: g.y - 10 + (i % 2) * 14, r: 22 })),
          ...Array.from({ length: 5 }, () => ({ x: rand(60, size.w - 60), y: rand(size.h * 0.25, size.h * 0.6), r: rand(16, 26) })),
        ];
      }
      clock.current += dt;
      const L = lh(), p = ptr.current;
      if (p.inside || p.down) beam.current = Math.atan2(p.y - L.y, p.x - L.x);
      next.current -= dt;
      if (next.current <= 0) { ships.current.push({ x: rand(60, size.w - 60), y: -20, a: Math.PI / 2 + rand(-0.3, 0.3), lit: 0, gone: false }); next.current = Math.max(1.4, 4 - clock.current / 25); }
      const g = gate();
      for (const s of ships.current) {
        if (s.gone) continue;
        const ang = Math.atan2(s.y - L.y, s.x - L.x);
        let d = ang - beam.current; d = Math.atan2(Math.sin(d), Math.cos(d));
        s.lit = Math.abs(d) < 0.16 ? 1 : Math.max(0, s.lit - dt * 0.8);
        // lit ships steer for the gate; dark ones wander
        const want = s.lit > 0 ? Math.atan2(g.y - s.y, g.x - s.x) : s.a + Math.sin(clock.current * 1.7 + s.x) * 0.9;
        let turn = want - s.a; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
        s.a += Math.max(-1.6 * dt, Math.min(1.6 * dt, turn));
        const v = 34 + clock.current * 0.2;
        s.x += Math.cos(s.a) * v * dt; s.y += Math.sin(s.a) * v * dt;
        s.x = Math.max(10, Math.min(size.w - 10, s.x));
        if (Math.abs(s.x - g.x) < g.w / 2 && s.y > g.y) { s.gone = true; savedRef.current++; setSaved(savedRef.current); play("success"); fx.burst(s.x, s.y, T.current?.accent ?? "#888", 14); fx.text(s.x, s.y - 30, "+1", T.current?.accent ?? "#888"); }
        else if (rocks.current.some((r) => Math.hypot(r.x - s.x, r.y - s.y) < r.r + 10) || s.y > size.h) {
          s.gone = true; lostRef.current++; setLost(lostRef.current); play("thud"); fx.shake(0.8); fx.burst(s.x, s.y, "#b07a45", 16, 140);
          if (lostRef.current >= 3) { over.current = true; window.setTimeout(() => onEnd(savedRef.current), 900); }
        }
      }
      ships.current = ships.current.filter((s) => !s.gone);
    },
    () => {
      const c = ctx(), t = T.current;
      if (!c || !t || !size.w) return;
      c.fillStyle = t.dark ? "#0d1426" : "#2d3a55"; c.fillRect(0, 0, size.w, size.h);
      const L = lh(), b = beam.current;
      const gr = c.createRadialGradient(L.x, L.y, 10, L.x, L.y, size.h * 1.2);
      gr.addColorStop(0, "rgba(255,240,180,0.55)"); gr.addColorStop(1, "rgba(255,240,180,0.05)");
      c.fillStyle = gr; c.beginPath(); c.moveTo(L.x, L.y); c.arc(L.x, L.y, size.h * 1.4, b - 0.16, b + 0.16); c.closePath(); c.fill();
      for (const r of rocks.current) drawSprite(c, "rock", r.x, r.y, r.r * 2.4);
      const g = gate();
      c.setLineDash([5, 5]); c.strokeStyle = "#9fd8b8"; c.lineWidth = 2; c.beginPath(); c.moveTo(g.x - g.w / 2, g.y + 14); c.lineTo(g.x + g.w / 2, g.y + 14); c.stroke(); c.setLineDash([]);
      label(c, tx("harbour", "liman"), g.x, g.y + 30, "#cfe3f2", 11);
      for (const s of ships.current) { c.globalAlpha = 0.55 + s.lit * 0.45; drawSprite(c, "shiptop", s.x, s.y, 44, s.a); }
      c.globalAlpha = 1;
      drawSprite(c, "art:lighthouse", L.x, L.y - 20, 74);
      fx.end(c, t);
    },
  );

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Safe", "Kurtarılan")} <b>{saved}</b></span><span>{tx("Wrecks", "Batık")} {"✕".repeat(lost)}{"·".repeat(Math.max(0, 3 - lost))}</span></div>
      <div className="kit-stage" ref={wrap}><canvas ref={canvas} /></div>
      <p className="kit-note game-note mono">{tx("Move your pointer to aim the beam. Ships in the light steer for the harbour; ships in the dark drift and may hit the rocks.", "Işığı çevirmek için imleci oynat. Işıktaki gemiler limana yönelir; karanlıktakiler sürüklenir ve kayalara çarpabilir.")}</p>
    </div>
  );
}

export default function Lighthouse() {
  const run = useRun("lighthouse", BEST_KEY);
  if (run.end) {
    return (
      <Result
        slug="lighthouse"
        eyebrow={run.end.newBest ? tx("Three wrecks · new best", "Üç batık · yeni rekor") : tx("Three wrecks", "Üç batık")}
        title={run.end.score >= 25 ? tx("Keeper of the light.", "Fenerin bekçisi.") : run.end.score >= 10 ? tx("Many safe harbours.", "Birçok güvenli liman.") : tx("A rough night at sea.", "Denizde zor bir gece.")}
        stat={{ value: String(run.end.score), label: tx("ships home safe", "gemi limana vardı") }}
        onReplay={run.replay}
        share={tx(`Doodad · Lighthouse: ${run.end.score} ships home safe.`, `Doodad · Fener: ${run.end.score} gemi limana vardı.`)}
      >
        <p className="lede">{tx(`Your best is ${run.end.best}. Ships come more often the longer you last.`, `Rekorun ${run.end.best}. Dayandıkça gemiler daha sık geliyor.`)}</p>
      </Result>
    );
  }
  return <Night key={run.key} onEnd={(n) => run.finish(n)} />;
}
