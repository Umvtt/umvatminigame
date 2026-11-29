import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { formatSeconds } from "../../lib/format";
import { tx } from "../../lib/i18n";
import { markPlayed } from "../../lib/progress";
import { play } from "../../lib/sound";
import { clamp, drawSprite, Fx, hatch, ink, label, loadSprites, readBest, saveBest, theme, useCanvas, useLoop, usePointer, type Theme } from "../_kit";

loadSprites(["broom", "hand"]);

export const BEST_KEY = "balance:best";
const L = 210; // broom length, px
const G = 900; // gravity, px/s²

/** An inverted pendulum: the broom stands on your pointer; move under it to keep it up. */
function Stage({ onEnd }: { onEnd: (s: number) => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const ptr = usePointer(wrap);
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const st = useRef({ x: 0, cam: 0, vx: 0, th: 0.02, w: 0, t: 0, wind: 0, gust: 0, started: false, over: false });
  const keys = useRef({ l: false, r: false });
  const [time, setTime] = useState(0);

  useEffect(() => {
    T.current = theme(wrap.current);
    fx.el = canvas.current;
    const k = (v: boolean) => (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a") { keys.current.l = v; e.preventDefault(); }
      if (e.key === "ArrowRight" || e.key === "d") { keys.current.r = v; e.preventDefault(); }
    };
    const dn = k(true), up = k(false);
    window.addEventListener("keydown", dn); window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", dn); window.removeEventListener("keyup", up); };
  }, [wrap]);

  useLoop(
    (dt) => {
      fx.update(dt);
      const s = st.current;
      if (!size.w || s.over) return;
      if (!s.x) { s.x = size.w / 2; s.cam = 0; }
      const p = ptr.current;
      // the hand follows the pointer (in world space), or the arrow keys
      let want = s.x;
      if (p.inside || p.down) want = p.x + s.cam;
      if (keys.current.l) want = s.x - 380 * dt;
      if (keys.current.r) want = s.x + 380 * dt;
      const nvx = ((want - s.x) / dt) * 0.35 + s.vx * 0.65;
      const ax = (nvx - s.vx) / dt;
      s.vx = nvx;
      s.x += s.vx * dt;
      // no walls: near either edge the floor scrolls, so there's always room to move under the broom
      const sx = s.x - s.cam, band = size.w * 0.22;
      const push = sx < band ? sx - band : sx > size.w - band ? sx - (size.w - band) : 0;
      s.cam += Math.max(-420, Math.min(420, push * 5)) * dt;
      if (!s.started) { if (p.inside || p.down || keys.current.l || keys.current.r) s.started = true; else return; }
      s.t += dt;
      // gravity eases in over the first five seconds; wind only after twelve
      const ease = Math.min(1, 0.3 + s.t / 5);
      if (s.t > 12) {
        s.gust -= dt;
        if (s.gust <= 0) { s.wind = (Math.random() - 0.5) * Math.min(3, 1 + (s.t - 12) / 20); s.gust = 2 + Math.random() * 3; }
      }
      const alpha = (G / L) * ease * Math.sin(s.th) - (clamp(ax, -6000, 6000) / L) * Math.cos(s.th) + s.wind - s.w * 0.9;
      s.w += alpha * dt;
      s.th += s.w * dt;
      if (Math.abs(s.th) > 1.35) { s.over = true; play("thud"); fx.shake(1); window.setTimeout(() => onEnd(s.t), 700); }
    },
    () => {
      const g = ctx(), t = T.current, s = st.current;
      if (!g || !t || !size.w) return;
      g.clearRect(0, 0, size.w, size.h);
      const by = size.h - 70, hx = s.x - s.cam;
      // the floor: tick marks that slide as it scrolls
      g.strokeStyle = t.fg; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, size.h - 18); g.lineTo(size.w, size.h - 18); g.stroke();
      g.strokeStyle = t.muted; g.lineWidth = 1;
      for (let x = -((s.cam % 60) + 60) % 60; x < size.w; x += 60) { g.beginPath(); g.moveTo(x, size.h - 18); g.lineTo(x - 10, size.h - 8); g.stroke(); }
      // wind marks
      if (Math.abs(s.wind) > 0.3) {
        g.strokeStyle = t.muted; g.lineWidth = 1.2; g.globalAlpha = Math.min(0.7, Math.abs(s.wind) / 3);
        for (let i = 0; i < 5; i++) {
          const y = 60 + i * 40, x0 = ((performance.now() / 4 * Math.sign(s.wind) + i * 170) % (size.w + 100) + size.w + 100) % (size.w + 100) - 50;
          g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + 40 * Math.sign(s.wind), y); g.stroke();
        }
        g.globalAlpha = 1;
        label(g, `${s.wind > 0 ? "→" : "←"} ${tx("wind", "rüzgâr")}`, 18, 22, t.muted, 12, "left");
      }
      g.save();
      g.translate(hx, by);
      g.rotate(s.th);
      if (!drawSprite(g, "broom", 0, -L * 0.75, L * 1.5)) {
        ink(g, t, () => g.roundRect(-4, -L, 8, L, 4), "#b07a45");
        const head = () => { g.moveTo(-34, -L - 46); g.lineTo(34, -L - 46); g.lineTo(22, -L + 2); g.lineTo(-22, -L + 2); g.closePath(); };
        ink(g, t, head, "#e2c065");
        hatch(g, t, head, -34, -L - 46, 68, 48, 5);
      }
      g.restore();
      // hand
      if (!drawSprite(g, "hand", hx, by + 26, 64)) ink(g, t, () => g.roundRect(hx - 12, by - 2, 24, 50, 12), "#f0c6a0");
      if (!s.started) label(g, tx("Move your pointer onto the board to begin", "Başlamak için imleci alana getir"), size.w / 2, 40, t.muted, 13);
      else label(g, formatSeconds(s.t), size.w - 16, 22, t.fg, 16, "right");
      if (T.current) fx.end(g, T.current);
    },
  );

  useEffect(() => { const id = window.setInterval(() => setTime(st.current.t), 200); return () => window.clearInterval(id); }, []);

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Balanced", "Dengede")} <b>{formatSeconds(time)}</b></span><span>{readBest(BEST_KEY) ? tx(`Best ${formatSeconds(readBest(BEST_KEY)!)}`, `Rekor ${formatSeconds(readBest(BEST_KEY)!)}`) : ""}</span></div>
      <div className="kit-stage" ref={wrap}><canvas ref={canvas} /></div>
      <p className="kit-note game-note mono">{tx("Move under the broom to keep it upright: if it leans right, move right. Small, early moves work best. Near the edges the floor scrolls. Arrow keys work too.", "Süpürgeyi dik tutmak için altına doğru git: sağa yatarsa sağa git. Küçük ve erken hareketler en iyisi. Kenarlarda zemin kayar. Ok tuşları da olur.")}</p>
    </div>
  );
}

export default function Balance() {
  const [key, setKey] = useState(0);
  const [end, setEnd] = useState<{ s: number; nb: boolean } | null>(null);
  if (end) {
    return (
      <Result
        slug="balance"
        eyebrow={end.nb ? tx("It fell · new best", "Düştü · yeni rekor") : tx("It fell", "Düştü")}
        title={end.s > 40 ? tx("Circus-level balance.", "Sirk seviyesinde denge.") : end.s > 15 ? tx("Steady hands.", "Sağlam eller.") : tx("Gravity won.", "Yerçekimi kazandı.")}
        stat={{ value: formatSeconds(end.s), label: tx("balanced", "dengede") }}
        onReplay={() => { setEnd(null); setKey(key + 1); }}
        share={tx(`Doodad · Balance: I kept a broom up for ${formatSeconds(end.s)}.`, `Doodad · Denge: süpürgeyi ${formatSeconds(end.s)} dik tuttum.`)}
      >
        <p className="lede">{tx(`Your best is ${formatSeconds(readBest(BEST_KEY) ?? end.s)}. After twelve seconds the wind starts.`, `Rekorun ${formatSeconds(readBest(BEST_KEY) ?? end.s)}. On iki saniyeden sonra rüzgâr başlıyor.`)}</p>
      </Result>
    );
  }
  return <Stage key={key} onEnd={(s) => { const nb = saveBest(BEST_KEY, +s.toFixed(1)); markPlayed("balance"); play(nb ? "chord" : "reveal"); setEnd({ s, nb }); }} />;
}
