import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { tx } from "../../lib/i18n";
import { markPlayed } from "../../lib/progress";
import { play } from "../../lib/sound";
import { circle, drawSprite, drawSpriteRect, Fx, ink, label, loadSprites, rand, readBest, saveBest, theme, useCanvas, useLoop, usePointer, type Theme } from "../_kit";

loadSprites(["gull-up", "gull-down", "simit", "ferry"]);

export const BEST_KEY = "feed-the-gulls:best";
const THROWS = 20;
const GRAV = 520;

type Gull = { x: number; y: number; vx: number; ph: number; fed: number };
type Simit = { x: number; y: number; vx: number; vy: number; live: boolean };

function Ferry({ onEnd }: { onEnd: (caught: number) => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const ptr = usePointer(wrap);
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const accent = () => T.current?.accent ?? "#888";
  const gulls = useRef<Gull[]>([]);
  const simit = useRef<Simit | null>(null);
  const aim = useRef<{ x: number; y: number } | null>(null);
  const wind = useRef(0);
  const clock = useRef(0);
  const [thrown, setThrown] = useState(0);
  const [caught, setCaught] = useState(0);
  const caughtRef = useRef(0);
  const over = useRef(false);

  useEffect(() => { T.current = theme(wrap.current); fx.el = canvas.current; }, [wrap]);

  const origin = () => ({ x: 70, y: size.h - 96 });
  const spawn = (): Gull => {
    const left = Math.random() < 0.5;
    const sp = rand(60, 90 + clock.current * 0.8);
    return { x: left ? -40 : size.w + 40, y: rand(60, size.h * 0.55), vx: left ? sp : -sp, ph: Math.random() * 6, fed: 0 };
  };

  useLoop(
    (dt) => {
      fx.update(dt);
      if (!size.w || over.current) return;
      clock.current += dt;
      while (gulls.current.length < 3) gulls.current.push(spawn());
      for (const g of gulls.current) {
        g.ph += dt * 6;
        g.x += g.vx * dt;
        g.y += Math.sin(g.ph * 0.35) * 18 * dt;
        if (g.fed) { g.y -= 90 * dt; g.fed += dt; }
      }
      gulls.current = gulls.current.filter((g) => g.x > -80 && g.x < size.w + 80 && g.fed < 2.5);
      const p = ptr.current, o = origin();
      if (p.pressed) { p.pressed = false; if (!simit.current?.live && thrown < THROWS) aim.current = { x: p.x, y: p.y }; }
      if (p.released) {
        p.released = false;
        if (aim.current) {
          const dx = o.x - p.x, dy = o.y - p.y;
          const k = Math.min(1, Math.hypot(dx, dy) / 180);
          if (k > 0.08) {
            const a = Math.atan2(dy, dx), v = 220 + k * 520;
            simit.current = { x: o.x, y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, live: true };
            setThrown((n) => n + 1);
            play("whoosh");
          }
          aim.current = null;
        }
      }
      const s = simit.current;
      if (s?.live) {
        s.vx += wind.current * dt; s.vy += GRAV * dt;
        s.x += s.vx * dt; s.y += s.vy * dt;
        for (const g of gulls.current) {
          if (!g.fed && Math.hypot(g.x - s.x, g.y - s.y) < 30) {
            g.fed = 0.01; s.live = false;
            caughtRef.current++; setCaught(caughtRef.current);
            fx.burst(g.x, g.y, "#c98a3e", 14, 160); fx.text(g.x, g.y - 34, "+1", accent(), 18);
            play("success");
            break;
          }
        }
        if (s.live && (s.y > size.h - 40 || s.x > size.w + 40 || s.x < -40)) {
          if (s.y > size.h - 40) fx.burst(s.x, size.h - 40, "#8ec3f2", 10, 120);
          s.live = false; play("tick");
          wind.current = rand(-1, 1) * Math.min(220, 40 + thrown * 10);
        }
        if (!s.live) {
          wind.current = thrown < 3 ? 0 : rand(-1, 1) * Math.min(220, 20 + thrown * 10);
          if (thrown >= THROWS) { over.current = true; window.setTimeout(() => onEnd(caughtRef.current), 900); }
        }
      }
    },
    () => {
      const c = ctx(), t = T.current;
      if (!c || !t || !size.w) return;
      c.clearRect(0, 0, size.w, size.h);
      // sea
      const sea = size.h - 40;
      c.fillStyle = t.dark ? "#12283c" : "#cfe3f2"; c.fillRect(0, sea, size.w, 40);
      c.strokeStyle = t.fg; c.lineWidth = 1.2; c.beginPath();
      for (let x = 0; x < size.w; x += 30) { const y = sea + 8 + Math.sin((x + clock.current * 40) / 30) * 3; x ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.stroke();
      // ferry stern and rail
      if (!drawSpriteRect(c, "ferry", -6, size.h - 96, 160, 80)) {
        ink(c, t, () => c.rect(-4, size.h - 70, 150, 40), t.surface);
        c.strokeStyle = t.fg; c.lineWidth = 2; c.beginPath(); c.moveTo(-4, size.h - 92); c.lineTo(146, size.h - 92);
        for (let x = 10; x < 146; x += 22) { c.moveTo(x, size.h - 92); c.lineTo(x, size.h - 70); }
        c.stroke();
      }
      // wind flag
      const w = wind.current;
      label(c, `${w > 0 ? "→" : "←"} ${tx("wind", "rüzgâr")} ${Math.round(Math.abs(w) / 22)}`, size.w - 16, 22, t.muted, 12, "right");
      for (const g of gulls.current) {
        const flap = Math.sin(g.ph) * 10, dir = Math.sign(g.vx) || 1;
        c.save(); c.translate(g.x, g.y); c.scale(dir, 1);
        if (drawSprite(c, Math.sin(g.ph) > 0 ? "gull-up" : "gull-down", 0, 0, 76)) { if (g.fed) drawSprite(c, "simit", 34, 6, 20); c.restore(); continue; }
        ink(c, t, () => { c.moveTo(-4, 0); c.quadraticCurveTo(-18, -12 - flap, -34, -4 - flap); c.quadraticCurveTo(-20, -2, -4, 4); c.closePath(); }, t.surface, 1.4);
        ink(c, t, () => c.ellipse(0, 2, 16, 7, 0, 0, Math.PI * 2), t.surface, 1.5);
        ink(c, t, () => circle(c, 14, -3, 6), t.surface, 1.5);
        ink(c, t, () => { c.moveTo(19, -3); c.lineTo(28, -1); c.lineTo(19, 1); c.closePath(); }, "#f2b23a", 1);
        ink(c, t, () => { c.moveTo(4, 0); c.quadraticCurveTo(14, -16 - flap, 28, -10 - flap); c.quadraticCurveTo(16, -4, 6, 4); c.closePath(); }, t.surface, 1.4);
        if (g.fed) ink(c, t, () => { circle(c, 30, 2, 7); }, "#c98a3e", 1.4);
        c.restore();
      }
      const o = origin(), s = simit.current;
      if (s?.live && !drawSprite(c, "simit", s.x, s.y, 22)) ink(c, t, () => { circle(c, s.x, s.y, 8); circle(c, s.x, s.y, 3); }, "#c98a3e", 1.5);
      if (aim.current && ptr.current.down) {
        const p = ptr.current;
        c.strokeStyle = t.accent; c.lineWidth = 2; c.beginPath(); c.moveTo(o.x, o.y); c.lineTo(p.x, p.y); c.stroke();
        // a short preview of the start of the arc
        const dx = o.x - p.x, dy = o.y - p.y, k = Math.min(1, Math.hypot(dx, dy) / 180), a = Math.atan2(dy, dx), v = 220 + k * 520;
        c.fillStyle = t.accent;
        for (let i = 1; i < 6; i++) { const tt = i * 0.06; c.beginPath(); circle(c, o.x + Math.cos(a) * v * tt + 0.5 * w * tt * tt, o.y + Math.sin(a) * v * tt + 0.5 * GRAV * tt * tt, 2.5); c.fill(); }
      }
      if (!s?.live && !drawSprite(c, "simit", o.x, o.y, 22)) ink(c, t, () => { circle(c, o.x, o.y, 8); circle(c, o.x, o.y, 3); }, "#c98a3e", 1.5);
      if (T.current) fx.end(c, T.current);
    },
  );

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Caught", "Yakalandı")} <b>{caught}</b></span><span>{tx(`Simit left ${THROWS - thrown}`, `Kalan simit ${THROWS - thrown}`)}</span></div>
      <div className="kit-stage" ref={wrap}><canvas ref={canvas} /></div>
      <p className="kit-note game-note mono">{tx("Pull back from the simit and let go, like a slingshot. Lead the gulls, and mind the wind.", "Simitten geriye çek ve bırak, sapan gibi. Martıların önüne at, rüzgâra dikkat et.")}</p>
    </div>
  );
}

export default function FeedTheGulls() {
  const [key, setKey] = useState(0);
  const [end, setEnd] = useState<{ n: number; nb: boolean } | null>(null);
  if (end) {
    return (
      <Result
        slug="feed-the-gulls"
        eyebrow={end.nb ? tx("Out of simit · new best", "Simit bitti · yeni rekor") : tx("Out of simit", "Simit bitti")}
        title={end.n >= 14 ? tx("The gulls will follow you home.", "Martılar seni eve kadar takip edecek.") : end.n >= 7 ? tx("Well fed gulls.", "Doymuş martılar.") : tx("The sea ate well.", "Deniz iyi beslendi.")}
        stat={{ value: `${end.n}/${THROWS}`, label: tx("caught", "yakalandı") }}
        onReplay={() => { setEnd(null); setKey(key + 1); }}
        share={tx(`Doodad · Feed the Gulls: ${end.n} of ${THROWS} simit caught.`, `Doodad · Martılar: ${THROWS} simitin ${end.n} tanesi yakalandı.`)}
      >
        <p className="lede">{tx(`Your best is ${readBest(BEST_KEY)}. The wind changes after every throw.`, `Rekorun ${readBest(BEST_KEY)}. Rüzgâr her atıştan sonra değişir.`)}</p>
      </Result>
    );
  }
  return <Ferry key={key} onEnd={(n) => { const nb = saveBest(BEST_KEY, n); markPlayed("feed-the-gulls"); play(nb ? "chord" : "reveal"); setEnd({ n, nb }); }} />;
}
