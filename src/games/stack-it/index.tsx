import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { tx } from "../../lib/i18n";
import { markPlayed } from "../../lib/progress";
import { play } from "../../lib/sound";
import { drawSpriteRect, Fx, hatch, ink, label, loadSprites, readBest, rr, saveBest, theme, useCanvas, useLoop, usePointer, type Theme } from "../_kit";

loadSprites(["book", "box", "crate"]);

export const BEST_KEY = "stack-it:best";
const H = 26; // block height
const PERFECT = 5;

type Block = { x: number; w: number; kind: number };
type Falling = { x: number; y: number; w: number; vy: number; vr: number; r: number; kind: number };

/** Blocks slide in; drop each one on the tower. Whatever hangs over the edge breaks off. */
function Tower({ onEnd }: { onEnd: (h: number) => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const ptr = usePointer(wrap);
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const accent = () => T.current?.accent ?? "#888";
  const stack = useRef<Block[]>([]);
  const cur = useRef({ x: 0, dir: 1, speed: 160 });
  const falling = useRef<Falling[]>([]);
  const cam = useRef(0);
  const combo = useRef(0);
  const over = useRef(false);
  const [height, setHeight] = useState(0);
  const [msg, setMsg] = useState(() => tx("Tap, click or press Space to drop.", "Bırakmak için dokun, tıkla ya da boşluğa bas."));
  const drop = useRef(false);

  useEffect(() => {
    T.current = theme(wrap.current);
    fx.el = canvas.current;
    const k = (e: KeyboardEvent) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); drop.current = true; } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [wrap]);

  useLoop(
    (dt) => {
      fx.update(dt);
      if (!size.w || over.current) return;
      if (!stack.current.length) {
        const w = Math.min(220, size.w * 0.5);
        stack.current = [{ x: (size.w - w) / 2, w, kind: 0 }];
        cur.current = { x: 0, dir: 1, speed: 115 };
      }
      const top = stack.current[stack.current.length - 1];
      const c = cur.current;
      c.x += c.dir * c.speed * dt;
      if (c.x < -top.w * 0.6) { c.x = -top.w * 0.6; c.dir = 1; }
      if (c.x > size.w - top.w * 0.4) { c.x = size.w - top.w * 0.4; c.dir = -1; }
      if (ptr.current.pressed) { ptr.current.pressed = false; drop.current = true; }
      if (drop.current) {
        drop.current = false;
        const n = stack.current.length;
        const baseY = size.h - 40 - n * H;
        let left = Math.max(c.x, top.x), right = Math.min(c.x + top.w, top.x + top.w);
        if (Math.abs(c.x - top.x) <= PERFECT) {
          left = top.x; right = top.x + top.w;
          combo.current++;
          if (combo.current >= 3) { right = Math.min(top.x + top.w + 8, top.x + 260); combo.current = 0; setMsg(tx("Three perfect in a row: it grows back.", "Üst üste üç kusursuz: geri büyüdü.")); }
          else setMsg(tx("Perfect.", "Kusursuz."));
          play("success");
          fx.burst(c.x + top.w / 2, baseY + cam.current + H / 2, accent(), 16, 150); fx.text(c.x + top.w / 2, baseY + cam.current - 16, tx("Perfect!", "Kusursuz!"), accent());
        } else if (right - left <= 0) {
          falling.current.push({ x: c.x, y: baseY, w: top.w, vy: 0, vr: (Math.random() - 0.5) * 3, r: 0, kind: n % 4 });
          over.current = true;
          play("thud");
          fx.shake(1);
          window.setTimeout(() => onEnd(n - 1), 900);
          return;
        } else {
          combo.current = 0;
          const cut = c.x < left ? { x: c.x, w: left - c.x } : { x: right, w: c.x + top.w - right };
          falling.current.push({ ...cut, y: baseY, vy: 0, vr: (c.x < left ? -1 : 1) * 2, r: 0, kind: n % 4 });
          setMsg(tx(`${Math.round(cut.w)} px broke off.`, `${Math.round(cut.w)} px koptu.`));
          play("tap");
        }
        stack.current.push({ x: left, w: right - left, kind: n % 4 });
        setHeight(n);
        c.speed = Math.min(480, 115 + n * 12);
        c.x = c.dir > 0 ? -(right - left) * 0.6 : size.w - (right - left) * 0.4;
      }
      for (const f of falling.current) { f.vy += 1400 * dt; f.y += f.vy * dt; f.r += f.vr * dt; }
      falling.current = falling.current.filter((f) => f.y < size.h + cam.current + 200);
      const want = Math.max(0, stack.current.length * H - size.h * 0.55);
      cam.current += (want - cam.current) * Math.min(1, dt * 5);
    },
    () => {
      const g = ctx(), t = T.current;
      if (!g || !t || !size.w) return;
      g.clearRect(0, 0, size.w, size.h);
      g.save();
      g.translate(0, cam.current);
      const block = (x: number, y: number, w: number, kind: number) => {
        if (drawSpriteRect(g, ["book", "box", "crate", "book"][kind], x - 2, y - 1, w + 4, H)) return;
        const p = () => rr(g, x, y, w, H - 2, 3);
        const fill = [t.surface, t.soft, t.surface, t.surface][kind];
        ink(g, t, p, fill);
        if (kind === 1) hatch(g, t, p, x, y, w, H);
        if (kind === 2) { g.strokeStyle = t.fg; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 6, y + 8); g.lineTo(x + w - 6, y + 8); g.moveTo(x + 6, y + 15); g.lineTo(x + w - 6, y + 15); g.stroke(); }
        if (kind === 3) { g.strokeStyle = t.fg; g.lineWidth = 1; g.beginPath(); g.moveTo(x + w / 2, y + 2); g.lineTo(x + w / 2, y + H - 4); g.stroke(); }
      };
      // ground
      g.strokeStyle = t.fg; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, size.h - 40 + H); g.lineTo(size.w, size.h - 40 + H); g.stroke();
      stack.current.forEach((b, i) => block(b.x, size.h - 40 - i * H, b.w, b.kind));
      const top = stack.current[stack.current.length - 1];
      if (top && !over.current) block(cur.current.x, size.h - 40 - stack.current.length * H, top.w, stack.current.length % 4);
      for (const f of falling.current) {
        g.save(); g.translate(f.x + f.w / 2, f.y + H / 2); g.rotate(f.r); block(-f.w / 2, -H / 2, f.w, f.kind); g.restore();
      }
      g.restore();
      label(g, `${stack.current.length - 1}`, size.w - 18, 22, t.muted, 14, "right");
      if (T.current) fx.end(g, T.current);
    },
  );

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Height", "Yükseklik")} <b>{height}</b></span><span>{readBest(BEST_KEY) !== null ? tx(`Best ${readBest(BEST_KEY)}`, `Rekor ${readBest(BEST_KEY)}`) : ""}</span></div>
      <div className="kit-stage" ref={wrap}><canvas ref={canvas} /></div>
      <p className="kit-note game-note mono" aria-live="polite">{msg}</p>
    </div>
  );
}

export default function StackIt() {
  const [key, setKey] = useState(0);
  const [end, setEnd] = useState<{ h: number; nb: boolean } | null>(null);
  if (end) {
    return (
      <Result
        slug="stack-it"
        eyebrow={end.nb ? tx("It fell · new best", "Devrildi · yeni rekor") : tx("It fell", "Devrildi")}
        title={end.h >= 25 ? tx("A skyscraper.", "Bir gökdelen.") : end.h >= 12 ? tx("A proper tower.", "Gerçek bir kule.") : tx("A modest pile.", "Mütevazı bir yığın.")}
        stat={{ value: String(end.h), label: tx("blocks high", "blok yüksekliğinde") }}
        onReplay={() => { setEnd(null); setKey(key + 1); }}
        share={tx(`Doodad · Stack It: ${end.h} blocks high.`, `Doodad · Üst Üste: ${end.h} blok yükseklik.`)}
      >
        <p className="lede">{readBest(BEST_KEY) !== null ? tx(`Your best is ${readBest(BEST_KEY)}. `, `Rekorun ${readBest(BEST_KEY)}. `) : ""}{tx("Three perfect drops in a row make the block grow back a little.", "Üst üste üç kusursuz bırakış bloğu biraz büyütür.")}</p>
      </Result>
    );
  }
  return <Tower key={key} onEnd={(h) => { const nb = h > 0 && saveBest(BEST_KEY, h); markPlayed("stack-it"); play(nb ? "chord" : "reveal"); setEnd({ h, nb }); }} />;
}
