import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { tx } from "../../lib/i18n";
import { play } from "../../lib/sound";
import { drawSprite, Fx, loadSprites, rand, theme, tint, useCanvas, useLoop, usePointer, useRun, type Theme } from "../_kit";

const FLAVOURS = ["scoop-pink", "scoop-cream", "scoop-choc", "scoop-mint"];
const TINTS = ["#f2a7b8", "#f3dcae", "#9a6a46", "#9fd8b8"];
loadSprites(["cone", ...FLAVOURS]);
export const BEST_KEY = "scoop:best";
const SW = 58, SH = 34; // scoop size

type Falling = { x: number; y: number; v: number; f: number };

/** Move the cone under falling scoops. Off-centre catches make the tower lean; lean too far and it all topples. */
function Parlour({ onEnd }: { onEnd: (n: number) => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const ptr = usePointer(wrap);
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const cone = useRef({ x: 0 });
  const stack = useRef<{ off: number; f: number }[]>([]);
  const falling = useRef<Falling[]>([]);
  const clock = useRef(0), next = useRef(1), misses = useRef(0), over = useRef(false), wob = useRef(0);
  const keys = useRef({ l: false, r: false });
  const [hud, setHud] = useState({ n: 0, miss: 0, lean: 0 });

  useEffect(() => {
    T.current = theme(wrap.current); fx.el = canvas.current;
    const k = (v: boolean) => (e: KeyboardEvent) => { if (e.key === "ArrowLeft") { keys.current.l = v; e.preventDefault(); } if (e.key === "ArrowRight") { keys.current.r = v; e.preventDefault(); } };
    const a = k(true), b = k(false);
    window.addEventListener("keydown", a); window.addEventListener("keyup", b);
    return () => { window.removeEventListener("keydown", a); window.removeEventListener("keyup", b); };
  }, [wrap]);
  const lean = () => stack.current.reduce((s, x) => s + x.off, 0);

  useLoop(
    (dt) => {
      fx.update(dt);
      if (!size.w || over.current) return;
      if (!cone.current.x) cone.current.x = size.w / 2;
      clock.current += dt; wob.current += dt;
      const p = ptr.current;
      let want = cone.current.x;
      if (p.inside || p.down) want = p.x;
      if (keys.current.l) want -= 500 * dt;
      if (keys.current.r) want += 500 * dt;
      cone.current.x += (Math.max(40, Math.min(size.w - 40, want)) - cone.current.x) * Math.min(1, dt * 14);
      next.current -= dt;
      if (next.current <= 0) { falling.current.push({ x: rand(50, size.w - 50), y: -30, v: 120 + clock.current * 3, f: Math.floor(Math.random() * 4) }); next.current = Math.max(0.7, 1.8 - clock.current / 40); }
      const topY = size.h - 110 - stack.current.length * (SH * 0.62);
      const topX = cone.current.x + lean();
      for (const s of falling.current) {
        s.y += s.v * dt;
        if (s.y >= topY - SH / 2 && s.y < topY + 10 && Math.abs(s.x - topX) < SW * 0.6) {
          const off = (s.x - topX) * 0.45;
          stack.current.push({ off, f: s.f }); s.y = 1e9; play("tap");
          fx.burst(s.x, topY, TINTS[s.f], 8, 90); fx.text(s.x, topY - 30, Math.abs(off) < 4 ? tx("Perfect!", "Tam!") : "+1", T.current?.accent ?? "#888", 14);
          if (Math.abs(lean()) > SW * 0.8) { over.current = true; play("thud"); fx.shake(1); window.setTimeout(() => onEnd(stack.current.length - 1), 900); }
        } else if (s.y > size.h + 20 && s.y < 1e8) {
          s.y = 1e9; misses.current++; play("thud"); fx.burst(s.x, size.h - 8, TINTS[s.f], 10, 100);
          if (misses.current >= 3) { over.current = true; window.setTimeout(() => onEnd(stack.current.length), 900); }
        }
      }
      falling.current = falling.current.filter((s) => s.y < 1e8);
      setHud({ n: stack.current.length, miss: misses.current, lean: lean() / (SW * 0.8) });
    },
    () => {
      const c = ctx(), t = T.current;
      if (!c || !t || !size.w) return;
      c.clearRect(0, 0, size.w, size.h);
      const x0 = cone.current.x, base = size.h - 60;
      drawSprite(c, "cone", x0, base, 70);
      let acc = 0;
      stack.current.forEach((s, i) => {
        acc += s.off;
        const sway = Math.sin(wob.current * 3) * Math.min(6, Math.abs(acc) * 0.15) * (i / Math.max(1, stack.current.length));
        const x = x0 + acc + sway, y = base - 50 - i * (SH * 0.62);
        drawSprite(c, FLAVOURS[s.f], x, y, SW); tint(c, x, y + 2, SW * 0.42, SH * 0.42, TINTS[s.f], 0.8);
      });
      for (const s of falling.current) { drawSprite(c, FLAVOURS[s.f], s.x, s.y, SW); tint(c, s.x, s.y + 2, SW * 0.42, SH * 0.42, TINTS[s.f], 0.8); }
      fx.end(c, t);
    },
  );

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Scoops", "Top")} <b>{hud.n}</b></span><span>{tx("Dropped", "Düşen")} {"✕".repeat(hud.miss)}{"·".repeat(Math.max(0, 3 - hud.miss))}</span></div>
      <div className="kit-stage" ref={wrap}><canvas ref={canvas} /></div>
      <div className="kit-meter"><span className="mono">{tx("Lean", "Eğim")}</span><i style={{ transform: `scaleX(${Math.min(1, Math.abs(hud.lean))})` }} className={Math.abs(hud.lean) > 0.6 ? "is-hot" : ""} /></div>
      <p className="kit-note game-note mono">{tx("Move the cone with your pointer (or arrow keys). Catch scoops on the top of the stack; off-centre catches make it lean. Drop three and it's over.", "Külahı imleçle (ya da ok tuşlarıyla) oynat. Topları yığının tepesinde yakala; kenardan yakalamak yığını eğer. Üç top düşerse biter.")}</p>
    </div>
  );
}

export default function Scoop() {
  const run = useRun("scoop", BEST_KEY);
  if (run.end) {
    return (
      <Result
        slug="scoop"
        eyebrow={run.end.newBest ? tx("It's over · new best", "Bitti · yeni rekor") : tx("It's over", "Bitti")}
        title={run.end.score >= 15 ? tx("A towering cone.", "Dev bir külah.") : run.end.score >= 7 ? tx("A generous serving.", "Cömert bir porsiyon.") : tx("Single scoop.", "Tek top.")}
        stat={{ value: String(run.end.score), label: tx("scoops stacked", "top yığıldı") }}
        onReplay={run.replay}
        share={tx(`Doodad · Scoop: ${run.end.score} scoops on one cone.`, `Doodad · Dondurma: tek külahta ${run.end.score} top.`)}
      >
        <p className="lede">{tx(`Your best is ${run.end.best}.`, `Rekorun ${run.end.best}.`)}</p>
      </Result>
    );
  }
  return <Parlour key={run.key} onEnd={(n) => run.finish(n)} />;
}
