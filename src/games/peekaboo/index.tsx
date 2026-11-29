import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { tx } from "../../lib/i18n";
import { play } from "../../lib/sound";
import { drawSprite, Fx, loadSprites, rand, theme, useCanvas, useLoop, usePointer, useRun, type Theme } from "../_kit";

loadSprites(["bush", "eyes"]);
export const BEST_KEY = "peekaboo:best";
const TIME = 40;

type Spot = { x: number; y: number; s: number };
type Peek = { i: number; t: number; dur: number };

/** Eyes peek out of the bushes for a moment. Click them before they hide. Clicking an empty bush costs a point. */
function Park({ onEnd }: { onEnd: (found: number, missed: number) => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const ptr = usePointer(wrap);
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const spots = useRef<Spot[]>([]);
  const peeks = useRef<Peek[]>([]);
  const clock = useRef(0), next = useRef(1.2), found = useRef(0), missed = useRef(0), over = useRef(false);
  const [hud, setHud] = useState({ found: 0, missed: 0, left: TIME });

  useEffect(() => { T.current = theme(wrap.current); fx.el = canvas.current; }, [wrap]);

  useLoop(
    (dt) => {
      fx.update(dt);
      if (!size.w || over.current) return;
      if (!spots.current.length) {
        const cols = 4, rows = 3;
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) spots.current.push({ x: size.w * ((c + 0.5 + (r % 2) * 0.25) / (cols + 0.25)), y: size.h * (0.25 + r * 0.3), s: rand(0.85, 1.15) });
      }
      clock.current += dt;
      next.current -= dt;
      if (next.current <= 0) {
        const free = spots.current.map((_, i) => i).filter((i) => !peeks.current.some((p) => p.i === i));
        if (free.length) peeks.current.push({ i: free[Math.floor(Math.random() * free.length)], t: 0, dur: Math.max(0.55, 1.6 - clock.current / 30) });
        next.current = Math.max(0.4, 1.3 - clock.current / 40) * rand(0.6, 1.2);
      }
      for (const p of peeks.current) p.t += dt;
      peeks.current = peeks.current.filter((p) => p.t < p.dur);
      const p = ptr.current;
      if (p.pressed) {
        p.pressed = false;
        const hit = peeks.current.find((q) => { const s = spots.current[q.i]; return Math.hypot(s.x - p.x, s.y - 18 - p.y) < 46 * s.s; });
        if (hit) { const s = spots.current[hit.i]; found.current++; peeks.current = peeks.current.filter((q) => q !== hit); play("success"); fx.burst(s.x, s.y - 18, T.current?.accent ?? "#888", 14, 140); fx.text(s.x, s.y - 60, tx("Found!", "Buldun!"), T.current?.accent ?? "#888", 15); }
        else if (spots.current.some((s) => Math.hypot(s.x - p.x, s.y - p.y) < 60 * s.s)) { missed.current++; play("thud"); fx.text(p.x, p.y - 20, "−1", "#e0603a", 15); }
      }
      const left = Math.max(0, TIME - clock.current);
      setHud({ found: found.current, missed: missed.current, left });
      if (left <= 0) { over.current = true; window.setTimeout(() => onEnd(found.current, missed.current), 400); }
    },
    () => {
      const c = ctx(), t = T.current;
      if (!c || !t || !size.w) return;
      c.fillStyle = t.dark ? "#16201a" : "#eaf1e4"; c.fillRect(0, 0, size.w, size.h);
      spots.current.forEach((s, i) => {
        const peek = peeks.current.find((p) => p.i === i);
        if (peek) { const k = Math.min(1, peek.t / 0.15, (peek.dur - peek.t) / 0.15); drawSprite(c, "eyes", s.x, s.y - 18 - k * 10, 46 * s.s * Math.max(0.3, k)); }
        drawSprite(c, "bush", s.x, s.y + 10, 130 * s.s);
      });
      fx.end(c, t);
    },
  );

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Found", "Bulunan")} <b>{hud.found}</b> · {tx(`misses ${hud.missed}`, `ıska ${hud.missed}`)}</span><span>{Math.ceil(hud.left)}{tx("s", " sn")}</span></div>
      <div className="kit-stage" ref={wrap}><canvas ref={canvas} /></div>
      <p className="kit-note game-note mono">{tx("Click the eyes when they peek out. They hide faster as time goes on. Clicking a bush with nobody in it costs a point.", "Gözler göründüğünde onlara tıkla. Zaman geçtikçe daha çabuk saklanırlar. Boş bir çalıya tıklamak bir puan götürür.")}</p>
    </div>
  );
}

export default function Peekaboo() {
  const run = useRun<number>("peekaboo", BEST_KEY);
  if (run.end) {
    return (
      <Result
        slug="peekaboo"
        eyebrow={run.end.newBest ? tx("Time's up · new best", "Süre bitti · yeni rekor") : tx("Time's up", "Süre bitti")}
        title={run.end.score >= 30 ? tx("Nothing escapes you.", "Hiçbir şey gözünden kaçmıyor.") : run.end.score >= 18 ? tx("Sharp-eyed.", "Keskin gözlü.") : tx("They're good at hiding.", "Saklanmakta iyiler.")}
        stat={{ value: String(run.end.score), label: tx(`points · ${run.end.extra} misses`, `puan · ${run.end.extra} ıska`) }}
        onReplay={run.replay}
        share={tx(`Doodad · Peekaboo: ${run.end.score} points.`, `Doodad · Saklambaç: ${run.end.score} puan.`)}
      >
        <p className="lede">{tx(`Your best is ${run.end.best}.`, `Rekorun ${run.end.best}.`)}</p>
      </Result>
    );
  }
  return <Park key={run.key} onEnd={(f, m) => run.finish(Math.max(0, f - m), m)} />;
}
