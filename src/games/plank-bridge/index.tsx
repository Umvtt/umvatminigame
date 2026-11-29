import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { tx } from "../../lib/i18n";
import { play } from "../../lib/sound";
import { circle, drawSprite, drawSpriteRect, Fx, ink, label, loadSprites, theme, useCanvas, useLoop, usePointer, useRun, type Theme } from "../_kit";

loadSprites(["plank", "cart", "rock"]);
export const BEST_KEY = "plank-bridge:best";

type Lv = { planks: number; posts: [number, number][] }; // posts: x, top (fractions)
const LEVELS: Lv[] = [
  { planks: 4, posts: [[0.32, 0.6], [0.5, 0.6], [0.68, 0.6]] },
  { planks: 5, posts: [[0.28, 0.7], [0.42, 0.55], [0.56, 0.75], [0.7, 0.58]] },
  { planks: 5, posts: [[0.27, 0.6], [0.33, 0.85], [0.4, 0.6], [0.53, 0.62], [0.6, 0.85], [0.66, 0.6]] },
  { planks: 5, posts: [[0.27, 0.65], [0.33, 0.4], [0.4, 0.55], [0.47, 0.85], [0.53, 0.68], [0.66, 0.56], [0.72, 0.82]] },
];
const MAX = 0.3; // longest plank, as a share of the width
const SAFE = 0.73; // longer than this share of MAX and it sags under the cart
const SLOPE = 1.0;

/** Lay planks from post to post across the gap. Long planks sag and may snap under the cart, and you only have a few. */
function Gap({ level, onDone }: { level: number; onDone: (spare: number, ok: boolean) => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const ptr = usePointer(wrap);
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const L = LEVELS[level];
  const [path, setPath] = useState<number[]>([0]); // indices into points
  const [msg, setMsg] = useState(() => tx("Click the posts in order to lay planks from the left cliff to the right one.", "Soldaki uçurumdan sağdakine tahta döşemek için direklere sırayla tıkla."));
  const cart = useRef({ on: false, i: 0, k: 0, fall: 0, done: false });
  const [phase, setPhase] = useState<"build" | "drive" | "done">("build");

  useEffect(() => { T.current = theme(wrap.current); fx.el = canvas.current; }, [wrap]);
  const pts = () => [{ x: 0.14, y: 0.55 }, ...L.posts.map(([x, y]) => ({ x, y })), { x: 0.86, y: 0.55 }].map((p) => ({ x: p.x * size.w, y: p.y * size.h }));
  const len = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(b.x - a.x, b.y - a.y);

  useLoop(
    (dt) => {
      fx.update(dt);
      if (!size.w) return;
      const P = pts(), p = ptr.current;
      if (p.pressed && phase === "build") {
        p.pressed = false;
        const hit = P.findIndex((q, i) => i > 0 && Math.hypot(q.x - p.x, q.y - p.y) < 26);
        const last = path[path.length - 1];
        if (hit > 0 && hit !== last && !path.includes(hit)) {
          const a = P[last], b = P[hit];
          if (path.length - 1 >= L.planks) { setMsg(tx("No planks left. Press Undo.", "Tahta kalmadı. Geri al'a bas.")); play("thud"); }
          else if (len(a, b) > MAX * size.w) { setMsg(tx("Too far for one plank.", "Tek tahta için çok uzak.")); play("thud"); }
          else if (Math.abs(b.y - a.y) / Math.abs(b.x - a.x || 1) > SLOPE) { setMsg(tx("Too steep for the cart.", "Araba için çok dik.")); play("thud"); }
          else { setPath([...path, hit]); play("tap"); fx.burst((a.x + b.x) / 2, (a.y + b.y) / 2, "#b07a45", 6, 60); setMsg(len(a, b) > MAX * SAFE * size.w ? tx("That one's long: it will sag.", "Bu uzun: sarkacak.") : tx("Solid.", "Sağlam.")); }
        }
      }
      const c = cart.current;
      if (c.on && !c.done) {
        const a = P[path[c.i]], b = P[path[c.i + 1]];
        c.k += (90 / len(a, b)) * dt;
        const weak = len(a, b) > MAX * SAFE * size.w;
        if (weak && c.k > 0.5 && !c.fall) { c.fall = 0.01; play("thud"); fx.shake(1); fx.burst((a.x + b.x) / 2, (a.y + b.y) / 2, "#b07a45", 18, 160); }
        if (c.fall) { c.fall += dt; if (c.fall > 1.2) { c.done = true; setPhase("done"); setMsg(tx("Snap! The long plank broke.", "Çat! Uzun tahta kırıldı.")); window.setTimeout(() => onDone(0, false), 900); } }
        else if (c.k >= 1) { c.k = 0; c.i++; if (c.i >= path.length - 1) { c.done = true; setPhase("done"); play("success"); const sp = L.planks - (path.length - 1); fx.text(P[P.length - 1].x, P[P.length - 1].y - 50, tx("Made it!", "Geçti!"), T.current?.accent ?? "#888", 20); window.setTimeout(() => onDone(sp, true), 1100); } }
      }
    },
    () => {
      const g = ctx(), t = T.current;
      if (!g || !t || !size.w) return;
      g.clearRect(0, 0, size.w, size.h);
      const P = pts();
      ink(g, t, () => { g.moveTo(-4, P[0].y); g.lineTo(P[0].x, P[0].y); g.lineTo(P[0].x - 30, size.h + 4); g.lineTo(-4, size.h + 4); g.closePath(); }, t.dark ? "#2a2d33" : "#d8d2c4");
      const E = P[P.length - 1];
      ink(g, t, () => { g.moveTo(size.w + 4, E.y); g.lineTo(E.x, E.y); g.lineTo(E.x + 30, size.h + 4); g.lineTo(size.w + 4, size.h + 4); g.closePath(); }, t.dark ? "#2a2d33" : "#d8d2c4");
      g.fillStyle = t.dark ? "#12283c" : "#cfe3f2"; g.fillRect(P[0].x - 30, size.h - 34, E.x - P[0].x + 60, 34);
      for (let i = 1; i < P.length - 1; i++) {
        ink(g, t, () => g.rect(P[i].x - 9, P[i].y, 18, size.h - P[i].y), t.dark ? "#3a3f48" : "#bdb6a8", 1.6);
        drawSprite(g, "rock", P[i].x, P[i].y + 6, 34);
      }
      // reach hint from the last post
      const last = P[path[path.length - 1]];
      if (phase === "build") { g.setLineDash([3, 6]); g.strokeStyle = t.muted; g.lineWidth = 1; g.beginPath(); circle(g, last.x, last.y, MAX * size.w); g.stroke(); g.setLineDash([]); }
      const c = cart.current;
      for (let i = 0; i < path.length - 1; i++) {
        const a = P[path[i]], b = P[path[i + 1]];
        const weak = len(a, b) > MAX * SAFE * size.w;
        const broken = c.fall && i === c.i;
        g.save(); g.translate(a.x, a.y); g.rotate(Math.atan2(b.y - a.y, b.x - a.x) + (broken ? c.fall * 0.8 : 0));
        drawSpriteRect(g, "plank", 0, -9, len(a, b), 18);
        if (weak) { g.fillStyle = "rgba(224,96,58,0.25)"; g.fillRect(0, -5, len(a, b), 10); }
        g.restore();
      }
      P.forEach((q, i) => { if (i > 0) ink(g, t, () => circle(g, q.x, q.y, 7), path.includes(i) ? t.accent : t.surface, 1.6); });
      // the cart
      if (c.on) {
        const a = P[path[Math.min(c.i, path.length - 2)]], b = P[path[Math.min(c.i + 1, path.length - 1)]];
        const k = c.done && !c.fall ? 1 : c.k;
        const x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k + (c.fall ? c.fall * c.fall * 300 : 0);
        drawSprite(g, "cart", x, y - 22, 54, Math.atan2(b.y - a.y, b.x - a.x));
      } else drawSprite(g, "cart", P[0].x - 40, P[0].y - 22, 54);
      label(g, tx(`planks ${L.planks - (path.length - 1)}`, `tahta ${L.planks - (path.length - 1)}`), 16, 20, t.muted, 12, "left");
      fx.end(g, t);
    },
  );

  const complete = path[path.length - 1] === LEVELS[level].posts.length + 1;
  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Gap", "Boşluk")} <b>{level + 1}</b> / {LEVELS.length}</span><span>{tx(`Planks left ${L.planks - (path.length - 1)}`, `Kalan tahta ${L.planks - (path.length - 1)}`)}</span></div>
      <div className="kit-stage" ref={wrap}><canvas ref={canvas} /></div>
      <div className="kit-row">
        <button type="button" className="button button-ghost" disabled={phase !== "build" || path.length < 2} onClick={() => setPath(path.slice(0, -1))}>{tx("Undo", "Geri al")}</button>
        <button type="button" className="button" disabled={phase !== "build" || !complete} onClick={() => { cart.current.on = true; setPhase("drive"); play("whoosh"); }}>{tx("Send the cart", "Arabayı gönder")} <span className="arrow" aria-hidden>→</span></button>
      </div>
      <p className="kit-note game-note mono" aria-live="polite">{msg} {tx("Planks longer than ¾ of the dashed reach turn red: they may snap.", "Kesikli erişimin ¾'ünden uzun tahtalar kırmızı olur: kırılabilir.")}</p>
    </div>
  );
}

export default function PlankBridge() {
  const run = useRun<number>("plank-bridge", BEST_KEY);
  const [level, setLevel] = useState(0);
  const [spare, setSpare] = useState(0);
  const [tries, setTries] = useState(0);
  if (run.end) {
    return (
      <Result
        slug="plank-bridge"
        eyebrow={run.end.newBest ? tx("Four crossings · new best", "Dört geçiş · yeni rekor") : tx("Four crossings", "Dört geçiş")}
        title={run.end.extra === 0 ? tx("Built right first time.", "İlk seferde doğru kuruldu.") : tx("The cart made it.", "Araba geçti.")}
        stat={{ value: String(run.end.score), label: tx(`points · ${run.end.extra} broken`, `puan · ${run.end.extra} kırık`) }}
        onReplay={() => { setLevel(0); setSpare(0); setTries(0); run.replay(); }}
        share={tx(`Doodad · Plank Bridge: ${run.end.score} points.`, `Doodad · Köprü: ${run.end.score} puan.`)}
      >
        <p className="lede">{tx(`You get 10 points per crossing and 5 per spare plank; a broken bridge costs 5. Your best is ${run.end.best}.`, `Her geçiş 10, her artan tahta 5 puan; kırılan köprü 5 puan götürür. Rekorun ${run.end.best}.`)}</p>
      </Result>
    );
  }
  return (
    <Gap
      key={`${run.key}-${level}-${tries}`}
      level={level}
      onDone={(sp, ok) => {
        if (!ok) { setTries(tries + 1); return; }
        const s = spare + sp;
        if (level + 1 < LEVELS.length) { setSpare(s); setLevel(level + 1); return; }
        run.finish(Math.max(1, 40 + s * 5 - tries * 5), tries);
      }}
    />
  );
}
