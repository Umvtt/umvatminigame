import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { tx } from "../../lib/i18n";
import { play } from "../../lib/sound";
import { drawSprite, Fx, label, loadSprites, theme, useCanvas, useLoop, usePointer, useRun, type Theme } from "../_kit";

loadSprites(["art:kite", "walker"]);
export const BEST_KEY = "kite:best";
const TIME = 60;

/** Hold to pull the line (the kite climbs, harder in strong wind); let go to give it slack. Too low crashes; pulling hard in a gust snaps the line. */
function Sky({ onEnd }: { onEnd: (points: number, why: "time" | "crash" | "snap") => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const ptr = usePointer(wrap);
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const s = useRef({ h: 0.45, vh: 0, t: 0, wind: 0.6, strain: 0, points: 0, over: false, sway: 0 });
  const key = useRef(false);
  const [hud, setHud] = useState({ pts: 0, left: TIME, strain: 0, wind: 0.6 });

  useEffect(() => {
    T.current = theme(wrap.current); fx.el = canvas.current;
    const d = (v: boolean) => (e: KeyboardEvent) => { if (e.key === " ") { e.preventDefault(); key.current = v; } };
    const a = d(true), b = d(false);
    window.addEventListener("keydown", a); window.addEventListener("keyup", b);
    return () => { window.removeEventListener("keydown", a); window.removeEventListener("keyup", b); };
  }, [wrap]);

  useLoop(
    (dt) => {
      fx.update(dt);
      const k = s.current;
      if (k.over || !size.w) return;
      k.t += dt;
      // the wind: gentle for the first seconds, then gusty
      const gust = k.t < 5 ? 0 : 0.45 * Math.sin(k.t * 0.9) + 0.3 * Math.sin(k.t * 2.3 + 1) + 0.15 * Math.sin(k.t * 5.1);
      k.wind = Math.max(0.2, 0.65 + gust);
      const pulling = ptr.current.down || key.current;
      const lift = k.wind * (pulling ? 1.15 : 0.42) - 0.6;
      k.vh += (lift * 0.9 - k.vh * 1.6) * dt;
      k.h = Math.min(1, k.h + k.vh * dt);
      k.sway += dt * (1 + k.wind);
      k.strain = Math.max(0, Math.min(1.2, k.strain + (pulling && k.wind > 1.05 ? dt * 1.4 : -dt * 0.9)));
      const band = k.h > 0.55 && k.h < 0.82;
      k.points += dt * (band ? 2 : 1);
      if (k.strain >= 1) { k.over = true; play("thud"); fx.shake(1); window.setTimeout(() => onEnd(Math.round(k.points), "snap"), 900); }
      else if (k.h < 0.05) { k.over = true; play("thud"); fx.shake(1); window.setTimeout(() => onEnd(Math.round(k.points), "crash"), 900); }
      else if (k.t >= TIME) { k.over = true; play("success"); window.setTimeout(() => onEnd(Math.round(k.points), "time"), 500); }
      setHud({ pts: Math.round(k.points), left: Math.max(0, TIME - k.t), strain: k.strain, wind: k.wind });
    },
    () => {
      const c = ctx(), t = T.current, k = s.current;
      if (!c || !t || !size.w) return;
      c.clearRect(0, 0, size.w, size.h);
      const ground = size.h - 30, top = 30;
      const y = ground - k.h * (ground - top), x = size.w * 0.62 + Math.sin(k.sway) * 20;
      // the golden band
      const by0 = ground - 0.82 * (ground - top), by1 = ground - 0.55 * (ground - top);
      c.fillStyle = t.soft; c.fillRect(0, by0, size.w, by1 - by0);
      label(c, tx("×2 zone", "×2 bölge"), size.w - 14, by0 + 12, t.muted, 11, "right");
      // wind streaks
      c.strokeStyle = t.muted; c.lineWidth = 1.2; c.globalAlpha = 0.5;
      for (let i = 0; i < 6; i++) { const wx = ((k.t * 120 * k.wind + i * 190) % (size.w + 80)) - 40, wy = 50 + i * 45; c.beginPath(); c.moveTo(wx, wy); c.lineTo(wx + 30 + k.wind * 30, wy); c.stroke(); }
      c.globalAlpha = 1;
      c.strokeStyle = t.fg; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, ground); c.lineTo(size.w, ground); c.stroke();
      // line from the hand to the kite, tighter when pulling
      const hx = 60, hy = ground - 40;
      c.strokeStyle = k.strain > 0.6 ? "#e0603a" : t.fg; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(hx, hy); c.quadraticCurveTo((hx + x) / 2, (hy + y) / 2 + (ptr.current.down || key.current ? 10 : 50), x, y + 20); c.stroke();
      drawSprite(c, "walker", hx - 6, ground - 34, 70);
      drawSprite(c, "art:kite", x, y, 92, Math.sin(k.sway * 1.3) * 0.15 + 0.2);
      if (T.current) fx.end(c, T.current);
    },
  );

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Points", "Puan")} <b>{hud.pts}</b></span><span>{tx("Wind", "Rüzgâr")} {"▮".repeat(Math.round(hud.wind * 4))} · {Math.ceil(hud.left)}{tx("s", " sn")}</span></div>
      <div className="kit-stage" ref={wrap}><canvas ref={canvas} /></div>
      <div className="kit-meter"><span className="mono">{tx("Line strain", "İp gerginliği")}</span><i style={{ transform: `scaleX(${Math.min(1, hud.strain)})` }} className={hud.strain > 0.6 ? "is-hot" : ""} /></div>
      <p className="kit-note game-note mono">{tx("Hold (or Space) to pull: the kite climbs. Let go to let it sink. Stay in the shaded band for double points. Pulling hard in strong gusts strains the line.", "Çekmek için basılı tut (ya da boşluk): uçurtma yükselir. Bırakınca alçalır. Çift puan için gölgeli bantta kal. Sert rüzgârda çok çekmek ipi zorlar.")}</p>
    </div>
  );
}

export default function Kite() {
  const run = useRun<"time" | "crash" | "snap">("kite", BEST_KEY);
  if (run.end) {
    const why = run.end.extra;
    return (
      <Result
        slug="kite"
        eyebrow={`${why === "time" ? tx("A full minute up", "Tam bir dakika havada") : why === "snap" ? tx("The line snapped", "İp koptu") : tx("It crashed", "Yere çakıldı")}${run.end.newBest ? tx(" · new best", " · yeni rekor") : ""}`}
        title={run.end.score >= 90 ? tx("Master of the wind.", "Rüzgârın efendisi.") : run.end.score >= 50 ? tx("A good flight.", "Güzel bir uçuş.") : tx("A bumpy flight.", "Sarsıntılı bir uçuş.")}
        stat={{ value: String(run.end.score), label: tx("points", "puan") }}
        onReplay={run.replay}
        share={tx(`Doodad · Kite: ${run.end.score} points.`, `Doodad · Uçurtma: ${run.end.score} puan.`)}
      >
        <p className="lede">{tx(`Your best is ${run.end.best}. A second in the shaded band is worth two.`, `Rekorun ${run.end.best}. Gölgeli bantta bir saniye iki puan eder.`)}</p>
      </Result>
    );
  }
  return <Sky key={run.key} onEnd={(p, why) => run.finish(p, why)} />;
}
