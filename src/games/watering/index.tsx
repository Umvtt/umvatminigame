import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { tx } from "../../lib/i18n";
import { play } from "../../lib/sound";
import { drawSprite, Fx, label, loadSprites, rand, theme, useCanvas, useLoop, usePointer, useRun, type Theme } from "../_kit";

loadSprites(["plantpot", "wiltpot", "art:watering"]);
export const BEST_KEY = "watering:best";
const PLANTS = 6, TIME = 60;

type Plant = { w: number; rate: number; bad: number; dead: boolean };

/** Every plant dries out at its own speed. Click to water it, but not too much: soggy roots rot. */
function Garden({ onEnd }: { onEnd: (pts: number, alive: number) => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const ptr = usePointer(wrap);
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const plants = useRef<Plant[]>(Array.from({ length: PLANTS }, () => ({ w: rand(0.55, 0.8), rate: rand(0.035, 0.07), bad: 0, dead: false })));
  const clock = useRef(0), pts = useRef(0), over = useRef(false), can = useRef({ x: 0, y: 0, t: 0 });
  const [hud, setHud] = useState({ pts: 0, left: TIME, alive: PLANTS });

  useEffect(() => {
    T.current = theme(wrap.current); fx.el = canvas.current;
    const k = (e: KeyboardEvent) => { const i = "123456".indexOf(e.key); if (i >= 0) water(i); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [wrap]);
  const pos = (i: number) => { const cols = 3, r = Math.floor(i / cols), c = i % cols; return { x: size.w * (0.2 + c * 0.3), y: size.h * (0.36 + r * 0.42) }; };
  const water = (i: number) => {
    const p = plants.current[i];
    if (!p || p.dead || over.current) return;
    p.w += 0.3;
    const q = pos(i);
    can.current = { x: q.x + 40, y: q.y - 70, t: 0.6 };
    fx.burst(q.x, q.y - 40, "#8ec3f2", 10, 90);
    play("tap");
  };

  useLoop(
    (dt) => {
      fx.update(dt);
      if (!size.w || over.current) return;
      clock.current += dt; can.current.t = Math.max(0, can.current.t - dt);
      const p = ptr.current;
      if (p.pressed) { p.pressed = false; for (let i = 0; i < PLANTS; i++) { const q = pos(i); if (Math.abs(p.x - q.x) < 60 && p.y > q.y - 110 && p.y < q.y + 50) water(i); } }
      let healthy = 0;
      plants.current.forEach((pl, i) => {
        if (pl.dead) return;
        pl.w -= pl.rate * (1 + clock.current / 80) * dt;
        const ok = pl.w > 0.25 && pl.w < 1.05;
        pl.bad = ok ? 0 : pl.bad + dt;
        if (ok) healthy++;
        if (pl.bad > 3.5) { pl.dead = true; const q = pos(i); play("thud"); fx.text(q.x, q.y - 80, pl.w <= 0.25 ? tx("Dried up", "Kurudu") : tx("Rotted", "Çürüdü"), "#e0603a", 14); }
      });
      pts.current += healthy * dt;
      const left = Math.max(0, TIME - clock.current), alive = plants.current.filter((x) => !x.dead).length;
      setHud({ pts: Math.round(pts.current), left, alive });
      if (left <= 0 || alive === 0) { over.current = true; play(alive ? "success" : "thud"); window.setTimeout(() => onEnd(Math.round(pts.current), alive), 600); }
    },
    () => {
      const c = ctx(), t = T.current;
      if (!c || !t || !size.w) return;
      c.clearRect(0, 0, size.w, size.h);
      plants.current.forEach((pl, i) => {
        const q = pos(i), wilt = pl.dead || pl.w <= 0.25;
        c.globalAlpha = pl.dead ? 0.4 : 1;
        drawSprite(c, wilt ? "wiltpot" : "plantpot", q.x, q.y - 40, 120);
        c.globalAlpha = 1;
        // water gauge: the band between the marks is healthy
        const gx = q.x - 50, gy = q.y + 26, gw = 100;
        c.fillStyle = t.line; c.fillRect(gx, gy, gw, 8);
        c.fillStyle = pl.w > 1.05 ? "#9a6a46" : pl.w <= 0.25 ? "#e0603a" : "#5aa6e8"; c.fillRect(gx, gy, gw * Math.min(1, pl.w / 1.3), 8);
        c.strokeStyle = t.fg; c.lineWidth = 1.2; c.strokeRect(gx, gy, gw, 8);
        for (const m of [0.25, 1.05]) { c.beginPath(); c.moveTo(gx + gw * (m / 1.3), gy - 3); c.lineTo(gx + gw * (m / 1.3), gy + 11); c.stroke(); }
        label(c, `${i + 1}`, q.x - 62, q.y - 90, t.muted, 11, "left");
      });
      if (can.current.t > 0) drawSprite(c, "art:watering", can.current.x, can.current.y, 80, -0.5);
      fx.end(c, t);
    },
  );

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Points", "Puan")} <b>{hud.pts}</b> · {tx(`${hud.alive} alive`, `${hud.alive} canlı`)}</span><span>{Math.ceil(hud.left)}{tx("s", " sn")}</span></div>
      <div className="kit-stage" ref={wrap}><canvas ref={canvas} /></div>
      <p className="kit-note game-note mono">{tx("Click a plant (or press 1–6) to water it. Keep each gauge between the two marks: too dry or too soggy for 3 seconds and it's gone. Healthy plants earn points every second.", "Sulamak için bitkiye tıkla (ya da 1–6). Her göstergeyi iki işaret arasında tut: 3 saniye fazla kuru ya da fazla ıslak kalırsa ölür. Sağlıklı bitkiler her saniye puan kazandırır.")}</p>
    </div>
  );
}

export default function Watering() {
  const run = useRun<number>("watering", BEST_KEY);
  if (run.end) {
    return (
      <Result
        slug="watering"
        eyebrow={run.end.newBest ? tx("A minute in the garden · new best", "Bahçede bir dakika · yeni rekor") : tx("A minute in the garden", "Bahçede bir dakika")}
        title={run.end.extra === PLANTS ? tx("Green fingers.", "Yeşil parmaklar.") : (run.end.extra ?? 0) >= 4 ? tx("A healthy garden.", "Sağlıklı bir bahçe.") : tx("A tough season.", "Zor bir mevsim.")}
        stat={{ value: String(run.end.score), label: tx(`points · ${run.end.extra} of ${PLANTS} alive`, `puan · ${PLANTS} bitkiden ${run.end.extra} canlı`) }}
        onReplay={run.replay}
        share={tx(`Doodad · Watering: ${run.end.score} points, ${run.end.extra}/${PLANTS} plants alive.`, `Doodad · Bahçe: ${run.end.score} puan, ${run.end.extra}/${PLANTS} bitki canlı.`)}
      >
        <p className="lede">{tx(`Your best is ${run.end.best}. Plants get thirstier as the minute goes on.`, `Rekorun ${run.end.best}. Dakika ilerledikçe bitkiler daha çok susar.`)}</p>
      </Result>
    );
  }
  return <Garden key={run.key} onEnd={(p, alive) => run.finish(p, alive)} />;
}
