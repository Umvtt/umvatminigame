import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { tx } from "../../lib/i18n";
import { play } from "../../lib/sound";
import { drawSprite, Fx, label, lerp, loadSprites, rand, theme, tint, useCanvas, useLoop, usePointer, useRun, type Theme } from "../_kit";

loadSprites(["loaf-gold"]);
export const BEST_KEY = "bake:best";
const OVENS = 3, TIME = 60;

type Oven = { d: number; rate: number; wait: number };
// doneness: 0 raw → 1 golden → 1.5 burnt
const colour = (d: number) => {
  const stops: [number, number[]][] = [[0, [241, 226, 196]], [0.75, [226, 178, 102]], [1, [211, 154, 82]], [1.25, [130, 80, 40]], [1.5, [50, 35, 25]]];
  for (let i = 1; i < stops.length; i++) if (d <= stops[i][0]) { const [a, ca] = stops[i - 1], [b, cb] = stops[i]; const k = (d - a) / (b - a); return `rgb(${ca.map((v, j) => Math.round(lerp(v, cb[j], k))).join(",")})`; }
  return "rgb(50,35,25)";
};

/** Three ovens, each baking at its own speed. Take each loaf out when it's golden: not pale, not burnt. */
function Bakery({ onEnd }: { onEnd: (pts: number, perfect: number) => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const ptr = usePointer(wrap);
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const ovens = useRef<Oven[]>(Array.from({ length: OVENS }, (_, i) => ({ d: 0, rate: 0.09 + i * 0.02, wait: i * 1.2 })));
  const clock = useRef(0), pts = useRef(0), perfect = useRef(0), over = useRef(false);
  const [hud, setHud] = useState({ pts: 0, left: TIME });

  useEffect(() => {
    T.current = theme(wrap.current); fx.el = canvas.current;
    const k = (e: KeyboardEvent) => { const i = "123".indexOf(e.key); if (i >= 0) take(i); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [wrap]);
  const slot = (i: number) => { const w = size.w / OVENS; return { x: w * i + w / 2, y: size.h * 0.52, w: Math.min(w * 0.8, 220) }; };
  const take = (i: number) => {
    const o = ovens.current[i];
    if (over.current || o.wait > 0) return;
    const s = slot(i);
    let add = -1, word = tx("Raw!", "Çiğ!");
    if (Math.abs(o.d - 1) < 0.08) { add = 3; word = tx("Golden!", "Altın sarısı!"); perfect.current++; fx.burst(s.x, s.y, "#e2b648", 22, 170); play("success"); }
    else if (o.d > 0.82 && o.d < 1.18) { add = 1; word = tx("Good", "İyi"); play("blip"); }
    else { if (o.d >= 1.18) word = tx("Overdone", "Fazla pişti"); play("thud"); fx.shake(0.4); }
    pts.current = Math.max(0, pts.current + add);
    fx.text(s.x, s.y - 70, `${word} ${add > 0 ? "+" : ""}${add}`, add > 0 ? (T.current?.accent ?? "#888") : "#e0603a", 16);
    Object.assign(o, { d: 0, wait: 1, rate: rand(0.08, 0.13) + clock.current / 900 });
  };

  useLoop(
    (dt) => {
      fx.update(dt);
      if (!size.w || over.current) return;
      clock.current += dt;
      const p = ptr.current;
      if (p.pressed) { p.pressed = false; const i = Math.floor(p.x / (size.w / OVENS)); if (i >= 0 && i < OVENS) take(i); }
      ovens.current.forEach((o, i) => {
        if (o.wait > 0) { o.wait -= dt; return; }
        o.d += o.rate * dt;
        if (o.d >= 1.5) { pts.current = Math.max(0, pts.current - 1); const s = slot(i); fx.burst(s.x, s.y - 30, "#555", 18, 60, -80); fx.text(s.x, s.y - 70, tx("Burnt! -1", "Yandı! -1"), "#e0603a", 16); play("thud"); Object.assign(o, { d: 0, wait: 1 }); }
      });
      const left = Math.max(0, TIME - clock.current);
      setHud({ pts: pts.current, left });
      if (left <= 0) { over.current = true; window.setTimeout(() => onEnd(pts.current, perfect.current), 500); }
    },
    () => {
      const c = ctx(), t = T.current;
      if (!c || !t || !size.w) return;
      c.clearRect(0, 0, size.w, size.h);
      ovens.current.forEach((o, i) => {
        const s = slot(i), h = s.w * 0.85;
        // oven box with a window
        c.fillStyle = t.dark ? "#2a2e36" : "#d8dbe0"; c.strokeStyle = t.fg; c.lineWidth = 2;
        c.beginPath(); c.roundRect(s.x - s.w / 2, s.y - h / 2, s.w, h, 12); c.fill(); c.stroke();
        c.fillStyle = t.dark ? "#3b1f12" : "#5a3a26"; c.beginPath(); c.roundRect(s.x - s.w * 0.4, s.y - h * 0.32, s.w * 0.8, h * 0.6, 8); c.fill(); c.stroke();
        c.fillStyle = `rgba(255,140,40,${0.15 + 0.1 * Math.sin(clock.current * 3 + i)})`; c.fillRect(s.x - s.w * 0.4, s.y - h * 0.32, s.w * 0.8, h * 0.6);
        if (o.wait <= 0) { drawSprite(c, "loaf-gold", s.x, s.y, s.w * 0.6); tint(c, s.x, s.y + 2, s.w * 0.27, s.w * 0.12, colour(o.d), 0.9); }
        // a doneness gauge with the golden window marked
        const gx = s.x - s.w * 0.4, gw = s.w * 0.8, gy = s.y + h / 2 + 14;
        c.fillStyle = t.line; c.fillRect(gx, gy, gw, 6);
        c.fillStyle = "rgba(226,182,72,0.8)"; c.fillRect(gx + gw * (0.92 / 1.5), gy - 2, gw * (0.16 / 1.5), 10);
        c.fillStyle = t.fg; c.fillRect(gx + gw * Math.min(1, o.d / 1.5) - 1.5, gy - 4, 3, 14);
        label(c, `${i + 1}`, s.x, s.y - h / 2 - 14, t.muted, 12);
      });
      fx.end(c, t);
    },
  );

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Points", "Puan")} <b>{hud.pts}</b></span><span>{Math.ceil(hud.left)}{tx("s", " sn")}</span></div>
      <div className="kit-stage" ref={wrap}><canvas ref={canvas} /></div>
      <p className="kit-note game-note mono">{tx("Click an oven (or press 1–3) to take its loaf out. Golden (the gold mark on the gauge) is +3, close is +1, pale or overdone is −1. Burnt loaves cost a point too.", "Somunu çıkarmak için fırına tıkla (ya da 1–3). Altın sarısı (göstergedeki altın işaret) +3, yakın +1, solgun ya da fazla pişmiş −1. Yanan somun da bir puan götürür.")}</p>
    </div>
  );
}

export default function Bake() {
  const run = useRun<number>("bake", BEST_KEY);
  if (run.end) {
    return (
      <Result
        slug="bake"
        eyebrow={run.end.newBest ? tx("Closing time · new best", "Kapanış · yeni rekor") : tx("Closing time", "Kapanış")}
        title={run.end.score >= 40 ? tx("Master baker.", "Usta fırıncı.") : run.end.score >= 20 ? tx("Fresh bread for everyone.", "Herkese taze ekmek.") : tx("A smoky bakery.", "Dumanlı bir fırın.")}
        stat={{ value: String(run.end.score), label: tx(`points · ${run.end.extra} golden`, `puan · ${run.end.extra} altın`) }}
        onReplay={run.replay}
        share={tx(`Doodad · Bake: ${run.end.score} points, ${run.end.extra} golden loaves.`, `Doodad · Ekmek: ${run.end.score} puan, ${run.end.extra} altın somun.`)}
      >
        <p className="lede">{tx(`Your best is ${run.end.best}. The ovens get faster as the day goes on.`, `Rekorun ${run.end.best}. Gün ilerledikçe fırınlar hızlanır.`)}</p>
      </Result>
    );
  }
  return <Bakery key={run.key} onEnd={(p, perfect) => run.finish(p, perfect)} />;
}
