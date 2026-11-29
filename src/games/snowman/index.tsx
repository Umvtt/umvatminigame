import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { tx } from "../../lib/i18n";
import { play } from "../../lib/sound";
import { circle, drawSprite, Fx, label, loadSprites, theme, useCanvas, useLoop, usePointer, useRun, type Theme } from "../_kit";

loadSprites(["snowball"]);
export const BEST_KEY = "snowman:best";
const SNOWMEN = 3;
const TARGETS = [1, 0.72, 0.48]; // bottom, middle, head, relative to the bottom

/** Hold to roll a snowball; it grows faster the bigger it gets. Let go at the dashed size. Three balls make a snowman. */
function Yard({ man, onDone }: { man: number; onDone: (pts: number) => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const ptr = usePointer(wrap);
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const st = useRef({ ball: 0, r: 8, rolling: false, x: 0, spin: 0, done: [] as number[], pts: 0, wait: 0, over: false });
  const key = useRef(false);
  const [hud, setHud] = useState({ ball: 0, pts: 0 });

  useEffect(() => {
    T.current = theme(wrap.current); fx.el = canvas.current;
    const d = (v: boolean) => (e: KeyboardEvent) => { if (e.key === " ") { e.preventDefault(); key.current = v; } };
    const a = d(true), b = d(false);
    window.addEventListener("keydown", a); window.addEventListener("keyup", b);
    return () => { window.removeEventListener("keydown", a); window.removeEventListener("keyup", b); };
  }, [wrap]);
  const base = () => Math.min(size.h * 0.2, 90) * (1 - man * 0.08);

  useLoop(
    (dt) => {
      fx.update(dt);
      const s = st.current;
      if (!size.w || s.over) return;
      if (s.wait > 0) { s.wait -= dt; return; }
      const hold = ptr.current.down || key.current;
      if (hold) {
        if (!s.rolling) { s.rolling = true; s.r = 8; s.x = 60; play("tap"); }
        s.r += (6 + s.r * (0.9 + man * 0.15)) * dt;
        s.x += 90 * dt; s.spin += dt * (90 / Math.max(6, s.r));
        if (s.x > size.w * 0.45) s.x = size.w * 0.45;
        if (Math.random() < dt * 12) fx.burst(s.x - s.r, size.h - 40, "#ffffff", 1, 50, 200);
      } else if (s.rolling) {
        s.rolling = false;
        const target = TARGETS[s.ball] * base();
        const err = Math.abs(s.r - target) / target;
        let p = Math.max(0, Math.round(100 - err * 220));
        const prev = s.done[s.done.length - 1];
        if (prev && s.r > prev * 1.02) { p = 0; play("thud"); fx.shake(0.8); fx.text(size.w * 0.7, size.h * 0.3, tx("Too big to stack!", "Üstüne konamayacak kadar büyük!"), "#e0603a", 16); }
        else { play(p > 80 ? "success" : "blip"); fx.text(size.w * 0.7, size.h * 0.3, `${p}`, T.current?.accent ?? "#888", 22); if (p > 80) fx.burst(size.w * 0.7, size.h * 0.4, "#cfe3f2", 16); }
        s.pts += p; s.done.push(Math.min(s.r, prev ?? Infinity)); s.ball++; s.r = 8; s.wait = 0.6;
        setHud({ ball: s.ball, pts: s.pts });
        if (s.ball >= 3) { s.over = true; window.setTimeout(() => onDone(s.pts), 1200); }
      }
    },
    () => {
      const c = ctx(), t = T.current, s = st.current;
      if (!c || !t || !size.w) return;
      c.fillStyle = t.dark ? "#141a24" : "#e8eef4"; c.fillRect(0, 0, size.w, size.h);
      const g = size.h - 40;
      c.fillStyle = t.dark ? "#d8e2ea" : "#ffffff"; c.fillRect(0, g, size.w, 40);
      c.strokeStyle = t.fg; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, g); c.lineTo(size.w, g); c.stroke();
      // the snowman so far, on the right
      const sx = size.w * 0.72;
      let y = g;
      s.done.forEach((r, i) => { drawSprite(c, "snowball", sx, y - r, r * 2.3); y -= r * 1.75; if (i === 2) { c.fillStyle = t.fg; c.beginPath(); circle(c, sx - r * 0.3, y + r * 0.6, 3); circle(c, sx + r * 0.3, y + r * 0.6, 3); c.fill(); c.fillStyle = "#f08a2a"; c.beginPath(); c.moveTo(sx, y + r * 0.85); c.lineTo(sx + r * 0.9, y + r * 0.95); c.lineTo(sx, y + r * 1.05); c.fill(); } });
      // where the next ball should end up, and the target size
      if (s.ball < 3) {
        const target = TARGETS[s.ball] * base();
        c.setLineDash([5, 5]); c.strokeStyle = t.accent; c.lineWidth = 2;
        c.beginPath(); circle(c, sx, y - target, target); c.stroke(); c.setLineDash([]);
        label(c, [tx("bottom", "alt"), tx("middle", "orta"), tx("head", "kafa")][s.ball], sx, y - target * 2 - 14, t.accent, 12);
        // the rolling ball
        if (s.rolling || s.r > 8) { c.save(); c.translate(s.x || 60, g - s.r); c.rotate(s.spin); drawSprite(c, "snowball", 0, 0, s.r * 2.3); c.restore(); }
        else label(c, tx("hold to roll", "yuvarlamak için basılı tut"), 120, g - 30, t.muted, 12);
        // same-size guide next to the rolling ball
        if (s.rolling) { c.setLineDash([3, 5]); c.strokeStyle = t.accent; c.globalAlpha = 0.6; c.beginPath(); circle(c, s.x, g - target, target); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
      }
      fx.end(c, t);
    },
  );

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Snowman", "Kardan adam")} <b>{man + 1}</b> / {SNOWMEN} · {tx("ball", "top")} {Math.min(3, hud.ball + 1)}/3</span><span>{tx("Points", "Puan")} <b>{hud.pts}</b></span></div>
      <div className="kit-stage" ref={wrap}><canvas ref={canvas} /></div>
      <p className="kit-note game-note mono">{tx("Hold (or Space) to roll: the ball grows, faster as it gets bigger. Let go when it matches the dashed circle. Each ball must be smaller than the one below.", "Yuvarlamak için basılı tut (ya da boşluk): top büyür, büyüdükçe daha hızlı. Kesikli daireye eşit olunca bırak. Her top alttakinden küçük olmalı.")}</p>
    </div>
  );
}

export default function Snowman() {
  const run = useRun("snowman", BEST_KEY);
  const [man, setMan] = useState(0);
  const [pts, setPts] = useState(0);
  if (run.end) {
    return (
      <Result
        slug="snowman"
        eyebrow={run.end.newBest ? tx("Three snowmen · new best", "Üç kardan adam · yeni rekor") : tx("Three snowmen", "Üç kardan adam")}
        title={run.end.score >= 750 ? tx("Perfectly proportioned.", "Kusursuz oranlar.") : run.end.score >= 500 ? tx("A fine family of snowmen.", "Güzel bir kardan adam ailesi.") : tx("Lumpy, but cheerful.", "Yamuk ama neşeli.")}
        stat={{ value: String(run.end.score), label: tx("points of 900", "/ 900 puan") }}
        onReplay={() => { setMan(0); setPts(0); run.replay(); }}
        share={tx(`Doodad · Snowman: ${run.end.score} of 900.`, `Doodad · Kardan Adam: 900 üzerinden ${run.end.score}.`)}
      >
        <p className="lede">{tx(`Your best is ${run.end.best}.`, `Rekorun ${run.end.best}.`)}</p>
      </Result>
    );
  }
  return <Yard key={`${run.key}-${man}`} man={man} onDone={(p) => { const all = pts + p; if (man + 1 < SNOWMEN) { setPts(all); setMan(man + 1); } else run.finish(all); }} />;
}
