import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { tx } from "../../lib/i18n";
import { markPlayed } from "../../lib/progress";
import { play } from "../../lib/sound";
import { circle, drawSprite, drawSpriteRect, Fx, ink, label, loadSprites, rand, readBest, saveBest, theme, useCanvas, useLoop, usePointer, type Theme } from "../_kit";

loadSprites(["moth-a", "moth-b", "bat", "lamp", "branch"]);

export const BEST_KEY = "moth:best";

type Branch = { x: number; gapY: number; gap: number };
type Bat = { x: number; y: number; ph: number };
type Lamp = { x: number; y: number; taken: boolean };

/** The moth drifts towards your pointer (it lags, so plan ahead). Lamps keep it going; branches and bats end it. */
function Night({ onEnd }: { onEnd: (m: number) => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const ptr = usePointer(wrap);
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const m = useRef({ x: 120, y: 200, vx: 0, vy: 0, energy: 1, dist: 0, over: false, started: false, flap: 0 });
  const branches = useRef<Branch[]>([]);
  const bats = useRef<Bat[]>([]);
  const lamps = useRef<Lamp[]>([]);
  const keys = useRef({ up: false, down: false });
  const [dist, setDist] = useState(0);
  const [energy, setEnergy] = useState(1);

  useEffect(() => {
    T.current = theme(wrap.current);
    fx.el = canvas.current;
    const k = (v: boolean) => (e: KeyboardEvent) => { if (e.key === "ArrowUp" || e.key === "w") { keys.current.up = v; e.preventDefault(); } if (e.key === "ArrowDown" || e.key === "s") { keys.current.down = v; e.preventDefault(); } };
    const dn = k(true), up = k(false);
    window.addEventListener("keydown", dn); window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", dn); window.removeEventListener("keyup", up); };
  }, [wrap]);

  useLoop(
    (dt) => {
      fx.update(dt);
      const s = m.current;
      if (!size.w || s.over) return;
      const p = ptr.current;
      if (!s.started) { s.y = size.h / 2; if (p.inside || p.down || keys.current.up || keys.current.down) s.started = true; else return; }
      const speed = 120 + s.dist * 0.08;
      s.dist += speed * dt / 10;
      let ty = p.inside || p.down ? p.y : s.y;
      if (keys.current.up) ty = s.y - 140;
      if (keys.current.down) ty = s.y + 140;
      // a lazy spring: the moth follows, but late
      s.vy += ((ty - s.y) * 9 - s.vy * 3.2) * dt;
      s.y += s.vy * dt;
      s.flap += dt * 14;
      s.energy -= dt * (s.dist < 25 ? 0 : 0.05);
      // the world scrolls left
      const last = branches.current[branches.current.length - 1];
      if (s.dist > 25 && (!last || last.x < size.w - Math.max(200, 300 - s.dist * 0.2))) {
        const gap = Math.max(110, 190 - s.dist * 0.12);
        branches.current.push({ x: size.w + 40, gapY: rand(gap / 2 + 20, size.h - gap / 2 - 20), gap });
        if (Math.random() < 0.7) lamps.current.push({ x: size.w + 40 + rand(90, 150), y: rand(60, size.h - 60), taken: false });
        if (s.dist > 60 && Math.random() < 0.45) bats.current.push({ x: size.w + 200, y: rand(80, size.h - 80), ph: Math.random() * 6 });
      }
      for (const b of branches.current) b.x -= speed * dt;
      for (const l of lamps.current) l.x -= speed * dt;
      for (const b of bats.current) { b.x -= (speed + 40) * dt; b.ph += dt * 3; }
      branches.current = branches.current.filter((b) => b.x > -60);
      lamps.current = lamps.current.filter((l) => l.x > -40);
      bats.current = bats.current.filter((b) => b.x > -40);
      for (const l of lamps.current) if (!l.taken && Math.hypot(l.x - s.x, l.y - s.y) < 28) { l.taken = true; s.energy = Math.min(1, s.energy + 0.3); play("blip"); fx.burst(l.x, l.y, "#f2c230", 14, 120, 0); fx.text(l.x, l.y - 26, "+30%", "#d9a21a", 13); }
      const hitBranch = branches.current.some((b) => Math.abs(b.x - s.x) < 18 && Math.abs(s.y - b.gapY) > b.gap / 2 - 10);
      const hitBat = bats.current.some((b) => Math.hypot(b.x - s.x, b.y + Math.sin(b.ph) * 40 - s.y) < 22);
      if (hitBranch || hitBat || s.energy <= 0 || s.y < 6 || s.y > size.h - 6) {
        s.over = true; play("thud");
        fx.shake(1);
        window.setTimeout(() => onEnd(Math.round(s.dist)), 800);
      }
      setDist(Math.round(s.dist)); setEnergy(s.energy);
    },
    () => {
      const c = ctx(), t = T.current, s = m.current;
      if (!c || !t || !size.w) return;
      c.fillStyle = t.dark ? "#0d1020" : "#e7e9f2"; c.fillRect(0, 0, size.w, size.h);
      for (const l of lamps.current) {
        if (l.taken) continue;
        const g = c.createRadialGradient(l.x, l.y, 2, l.x, l.y, 46); g.addColorStop(0, "rgba(255,231,163,.75)"); g.addColorStop(1, "rgba(255,231,163,0)");
        c.fillStyle = g; c.beginPath(); circle(c, l.x, l.y, 46); c.fill();
        if (!drawSprite(c, "lamp", l.x, l.y, 42)) ink(c, t, () => circle(c, l.x, l.y, 8), "#fff3c4", 1.4);
      }
      for (const b of branches.current) {
        const top = b.gapY - b.gap / 2, bot = b.gapY + b.gap / 2;
        if (drawSpriteRect(c, "branch", b.x - 30, -6, 60, top + 6)) {
          c.save(); c.translate(b.x, (bot + size.h) / 2); c.scale(1, -1); drawSpriteRect(c, "branch", -30, -(size.h - bot) / 2 - 6, 60, size.h - bot + 12); c.restore();
          continue;
        }
        ink(c, t, () => { c.moveTo(b.x - 10, -4); c.lineTo(b.x + 10, -4); c.lineTo(b.x + 6, top); c.lineTo(b.x - 6, top); c.closePath(); }, "#6b4a2b", 1.6);
        ink(c, t, () => { c.moveTo(b.x - 10, size.h + 4); c.lineTo(b.x + 10, size.h + 4); c.lineTo(b.x + 6, bot); c.lineTo(b.x - 6, bot); c.closePath(); }, "#6b4a2b", 1.6);
        ink(c, t, () => c.ellipse(b.x + 14, top - 16, 12, 5, -0.5, 0, Math.PI * 2), "#4c9a3c", 1.2);
        ink(c, t, () => c.ellipse(b.x - 14, bot + 16, 12, 5, -0.5, 0, Math.PI * 2), "#4c9a3c", 1.2);
      }
      for (const b of bats.current) {
        const y = b.y + Math.sin(b.ph) * 40, f = Math.sin(b.ph * 4) * 8;
        if (drawSprite(c, "bat", b.x, y, 58, Math.sin(b.ph * 4) * 0.12)) continue;
        ink(c, t, () => { c.moveTo(b.x, y); c.lineTo(b.x - 22, y - 8 - f); c.lineTo(b.x - 14, y + 2); c.lineTo(b.x - 6, y + 4); c.moveTo(b.x, y); c.lineTo(b.x + 22, y - 8 - f); c.lineTo(b.x + 14, y + 2); c.lineTo(b.x + 6, y + 4); }, t.fg, 1.4);
        ink(c, t, () => circle(c, b.x, y, 6), t.fg);
      }
      // the moth
      const w = 10 + Math.sin(s.flap) * 6;
      if (drawSprite(c, Math.sin(s.flap) > 0 ? "moth-a" : "moth-b", s.x, s.y, 48, Math.PI / 2 + Math.max(-0.4, Math.min(0.4, s.vy / 500)))) { /* drawn */ } else {
      c.save(); c.translate(s.x, s.y);
      ink(c, t, () => c.ellipse(-4, -w * 0.6, 9, w, -0.5, 0, Math.PI * 2), "#cbb894", 1.4);
      ink(c, t, () => c.ellipse(-4, w * 0.6, 8, w * 0.8, 0.5, 0, Math.PI * 2), "#b09d78", 1.4);
      ink(c, t, () => c.ellipse(0, 0, 9, 3.5, 0, 0, Math.PI * 2), "#7c6b50", 1.2);
      c.restore();
      }
      // energy bar
      c.fillStyle = t.muted; c.globalAlpha = 0.3; c.fillRect(16, 16, 120, 6); c.globalAlpha = 1;
      c.fillStyle = s.energy < 0.25 ? "#e0603a" : "#f2c230"; c.fillRect(16, 16, 120 * Math.max(0, s.energy), 6);
      if (!s.started) label(c, tx("Move your pointer here to fly", "Uçmak için imleci buraya getir"), size.w / 2, size.h / 2 + 40, t.muted, 13);
      if (T.current) fx.end(c, T.current);
    },
  );

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Distance", "Mesafe")} <b>{dist} m</b></span><span>{tx("Light", "Işık")} {Math.round(energy * 100)}%</span></div>
      <div className="kit-stage" ref={wrap}><canvas ref={canvas} /></div>
      <p className="kit-note game-note mono">{tx("The moth follows your pointer, a little late. Fly through lamps to keep your light up; dodge branches and bats. Arrow keys work too.", "Pervane imlecini biraz gecikmeyle izler. Işığını korumak için lambaların içinden geç; dallardan ve yarasalardan kaç. Ok tuşları da olur.")}</p>
    </div>
  );
}

export default function Moth() {
  const [key, setKey] = useState(0);
  const [end, setEnd] = useState<{ d: number; nb: boolean } | null>(null);
  if (end) {
    return (
      <Result
        slug="moth"
        eyebrow={end.nb ? tx("Lights out · new best", "Işıklar söndü · yeni rekor") : tx("Lights out", "Işıklar söndü")}
        title={end.d >= 600 ? tx("Through the whole night.", "Bütün gece boyunca.") : end.d >= 250 ? tx("A long flight.", "Uzun bir uçuş.") : tx("A short flutter.", "Kısa bir çırpınış.")}
        stat={{ value: `${end.d} m`, label: tx("flown", "uçuldu") }}
        onReplay={() => { setEnd(null); setKey(key + 1); }}
        share={tx(`Doodad · Moth: I flew ${end.d} m through the night.`, `Doodad · Pervane: gece boyunca ${end.d} m uçtum.`)}
      >
        <p className="lede">{tx(`Your best is ${readBest(BEST_KEY)} m. Gaps narrow and bats appear the further you go.`, `Rekorun ${readBest(BEST_KEY)} m. İlerledikçe aralıklar daralır, yarasalar çıkar.`)}</p>
      </Result>
    );
  }
  return <Night key={key} onEnd={(d) => { const nb = saveBest(BEST_KEY, d); markPlayed("moth"); play(nb ? "chord" : "reveal"); setEnd({ d, nb }); }} />;
}
