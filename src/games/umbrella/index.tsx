import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { tx } from "../../lib/i18n";
import { play } from "../../lib/sound";
import { drawSprite, Fx, loadSprites, rand, theme, useCanvas, useLoop, usePointer, useRun, type Theme } from "../_kit";

loadSprites(["walker", "art:umbrella"]);
export const BEST_KEY = "umbrella:best";
const TIME = 45;

type Drop = { x: number; y: number };

/** Someone walks home in the rain. Move the umbrella (it follows your pointer) to keep them dry as the wind shifts. */
function Street({ onEnd }: { onEnd: (dry: number) => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const ptr = usePointer(wrap);
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const drops = useRef<Drop[]>([]);
  const u = useRef({ off: 0 });
  const clock = useRef(0), wet = useRef(0), over = useRef(false), step = useRef(0);
  const keys = useRef({ l: false, r: false });
  const [hud, setHud] = useState({ dry: 100, left: TIME, wind: 0 });

  useEffect(() => {
    T.current = theme(wrap.current); fx.el = canvas.current;
    const k = (v: boolean) => (e: KeyboardEvent) => { if (e.key === "ArrowLeft") { keys.current.l = v; e.preventDefault(); } if (e.key === "ArrowRight") { keys.current.r = v; e.preventDefault(); } };
    const a = k(true), b = k(false);
    window.addEventListener("keydown", a); window.addEventListener("keyup", b);
    return () => { window.removeEventListener("keydown", a); window.removeEventListener("keyup", b); };
  }, [wrap]);
  const wind = () => (clock.current < 4 ? 0 : Math.sin(clock.current * 0.35) * 1.1 + Math.sin(clock.current * 0.9 + 2) * 0.4);

  useLoop(
    (dt) => {
      fx.update(dt);
      if (!size.w || over.current) return;
      clock.current += dt; step.current += dt * 6;
      const wx = size.w / 2, p = ptr.current;
      let want = u.current.off;
      if (p.inside || p.down) want = p.x - wx;
      if (keys.current.l) want -= 300 * dt;
      if (keys.current.r) want += 300 * dt;
      u.current.off += (Math.max(-150, Math.min(150, want)) - u.current.off) * Math.min(1, dt * 10);
      const w = wind();
      const rate = 60 + clock.current * 1.5;
      for (let i = 0; i < rate * dt; i++) drops.current.push({ x: rand(-200, size.w + 200), y: -10 });
      const ux = wx + u.current.off, uy = size.h - 190, ur = 70;
      for (const d of drops.current) {
        d.x += w * 260 * dt; d.y += 520 * dt;
        // the umbrella's canopy blocks drops
        if (d.y > uy - 8 && d.y < uy + 14 && Math.abs(d.x - ux) < ur) { d.y = 1e9; if (Math.random() < 0.1) fx.burst(d.x, uy, "#8ec3f2", 2, 40); }
        // the walker's body
        else if (d.y > size.h - 140 && d.y < size.h - 30 && Math.abs(d.x - wx) < 18) { d.y = 1e9; wet.current += 0.6; if (Math.random() < 0.3) fx.burst(d.x, d.y > 1e8 ? size.h - 100 : d.y, "#8ec3f2", 2, 40); }
      }
      drops.current = drops.current.filter((d) => d.y < size.h);
      const dry = Math.max(0, Math.round(100 - wet.current));
      const left = Math.max(0, TIME - clock.current);
      setHud({ dry, left, wind: w });
      if (dry <= 0 || left <= 0) { over.current = true; play(dry > 0 ? "success" : "thud"); window.setTimeout(() => onEnd(dry), 600); }
    },
    () => {
      const c = ctx(), t = T.current;
      if (!c || !t || !size.w) return;
      c.fillStyle = t.dark ? "#141a22" : "#dfe5ea"; c.fillRect(0, 0, size.w, size.h);
      // passing houses for a sense of walking
      c.strokeStyle = t.line; c.lineWidth = 1.4;
      for (let i = 0; i < 8; i++) { const x = ((i * 170 - clock.current * 40) % (size.w + 170) + size.w + 170) % (size.w + 170) - 120; const hh = 80 + (i % 3) * 30; c.strokeRect(x, size.h - 30 - hh, 110, hh); c.beginPath(); c.moveTo(x - 6, size.h - 30 - hh); c.lineTo(x + 55, size.h - 70 - hh); c.lineTo(x + 116, size.h - 30 - hh); c.stroke(); }
      c.strokeStyle = t.fg; c.beginPath(); c.moveTo(0, size.h - 30); c.lineTo(size.w, size.h - 30); c.stroke();
      c.strokeStyle = t.dark ? "#8ec3f2" : "#5d8fbf"; c.lineWidth = 1.3;
      const w = wind();
      c.beginPath(); for (const d of drops.current) { c.moveTo(d.x, d.y); c.lineTo(d.x - w * 6, d.y - 12); } c.stroke();
      const wx = size.w / 2;
      drawSprite(c, "walker", wx, size.h - 84 - Math.abs(Math.sin(step.current)) * 3, 110);
      const ux = wx + u.current.off;
      c.strokeStyle = t.fg; c.lineWidth = 1.4; c.beginPath(); c.moveTo(wx + 10, size.h - 110); c.lineTo(ux, size.h - 175); c.stroke();
      drawSprite(c, "art:umbrella", ux, size.h - 170, 160, -w * 0.15);
      fx.end(c, t);
    },
  );

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Dry", "Kuru")} <b>{hud.dry}%</b></span><span>{hud.wind > 0.2 ? tx("wind →", "rüzgâr →") : hud.wind < -0.2 ? tx("← wind", "← rüzgâr") : tx("calm", "sakin")} · {Math.ceil(hud.left)}{tx("s", " sn")}</span></div>
      <div className="kit-stage" ref={wrap}><canvas ref={canvas} /></div>
      <p className="kit-note game-note mono">{tx("The umbrella follows your pointer (or arrow keys). The wind blows the rain sideways, so hold it upwind. Get home in 45 seconds as dry as you can.", "Şemsiye imlecini izler (ya da ok tuşları). Rüzgâr yağmuru yana savurur, şemsiyeyi rüzgârın geldiği yana tut. 45 saniyede olabildiğince kuru eve var.")}</p>
    </div>
  );
}

export default function Umbrella() {
  const run = useRun("umbrella", BEST_KEY);
  if (run.end) {
    return (
      <Result
        slug="umbrella"
        eyebrow={run.end.newBest ? tx("Home · new best", "Eve varıldı · yeni rekor") : run.end.score > 0 ? tx("Home", "Eve varıldı") : tx("Soaked", "Sırılsıklam")}
        title={run.end.score >= 85 ? tx("Bone dry.", "Kupkuru.") : run.end.score >= 50 ? tx("A bit damp.", "Biraz nemli.") : tx("Drenched.", "Sırılsıklam.")}
        stat={{ value: `${run.end.score}%`, label: tx("dry", "kuru") }}
        onReplay={run.replay}
        share={tx(`Doodad · Umbrella: got home ${run.end.score}% dry.`, `Doodad · Şemsiye: eve %${run.end.score} kuru vardım.`)}
      >
        <p className="lede">{tx(`Your best is ${run.end.best}%.`, `Rekorun %${run.end.best}.`)}</p>
      </Result>
    );
  }
  return <Street key={run.key} onEnd={(d) => run.finish(d)} />;
}
