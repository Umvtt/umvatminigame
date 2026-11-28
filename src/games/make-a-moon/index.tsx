import { useEffect, useRef, useState } from "react";
import { useLocalStorage } from "../../hooks/useLocalStorage";

// Everything is simulated in a fixed logical space and scaled to fit the screen.
const W = 900;
const H = 560;
const CX = W / 2;
const CY = H / 2;
const PLANET_R = 34;
const MOON_R = 6;
const GM = 2.9e6; // tuned so a circular orbit 150px out takes ~7s
const PULL = 1.7; // launch speed (px/s) per px of slingshot pull
const MAX_SPEED = 620;
const MAX_MOONS = 14;
const STEP = 1 / 240;

type Moon = { x: number; y: number; vx: number; vy: number; angle: number; lastA: number; orbits: number; trail: number[]; id: number };
type Burst = { x: number; y: number; t: number };

const accel = (x: number, y: number) => {
  const dx = x - CX, dy = y - CY;
  const r2 = dx * dx + dy * dy;
  const r = Math.sqrt(r2);
  const k = -GM / (r2 * r);
  return [dx * k, dy * k];
};

export default function MakeAMoon() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [best, setBest] = useLocalStorage("make-a-moon:best", 0);
  const [stats, setStats] = useState({ inOrbit: 0, flying: 0, lost: 0 });
  const [note, setNote] = useState("Press anywhere in space, pull back, and let go.");
  const bestRef = useRef(best);
  bestRef.current = best;

  const world = useRef({
    moons: [] as Moon[],
    bursts: [] as Burst[],
    drag: null as null | { x: number; y: number; px: number; py: number },
    lost: 0,
    nextId: 1,
    stars: Array.from({ length: 90 }, (_, i) => [(i * 211.3) % W, (i * 97.7) % H, (i % 3) * 0.4 + 0.5]),
  });

  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext("2d")!;
    const w = world.current;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let colors = { fg: "#eee", muted: "#888", faint: "#555", accent: "#c8b28a", line: "rgba(255,255,255,.1)", surface: "#141416" };

    const readColors = () => {
      const s = getComputedStyle(el);
      const v = (n: string, f: string) => s.getPropertyValue(n).trim() || f;
      colors = { fg: v("--fg", colors.fg), muted: v("--muted", colors.muted), faint: v("--faint", colors.faint), accent: v("--accent", colors.accent), line: v("--line-2", colors.line), surface: v("--bg-2", colors.surface) };
    };
    const fit = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      el.width = W * dpr;
      el.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      readColors();
    };
    fit();
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", readColors);

    const toWorld = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
    };
    const launchVelocity = () => {
      const d = w.drag!;
      let vx = (d.x - d.px) * PULL, vy = (d.y - d.py) * PULL;
      const s = Math.hypot(vx, vy);
      if (s > MAX_SPEED) { vx *= MAX_SPEED / s; vy *= MAX_SPEED / s; }
      return [vx, vy];
    };
    const onDown = (e: PointerEvent) => {
      const [x, y] = toWorld(e);
      if (Math.hypot(x - CX, y - CY) < PLANET_R + MOON_R + 4) {
        setNote("That's the planet. Try a little further out.");
        return;
      }
      el.setPointerCapture(e.pointerId);
      w.drag = { x, y, px: x, py: y };
    };
    const onMove = (e: PointerEvent) => {
      if (!w.drag) return;
      const [x, y] = toWorld(e);
      w.drag.px = x;
      w.drag.py = y;
    };
    const onUp = () => {
      if (!w.drag) return;
      const [vx, vy] = launchVelocity();
      const a = Math.atan2(w.drag.y - CY, w.drag.x - CX);
      w.moons.push({ x: w.drag.x, y: w.drag.y, vx, vy, angle: 0, lastA: a, orbits: 0, trail: [], id: w.nextId++ });
      if (w.moons.length > MAX_MOONS) w.moons.shift();
      w.drag = null;
      setNote(Math.hypot(vx, vy) < 20 ? "That one just… dropped." : "Launched.");
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);

    const lose = (m: Moon, why: string) => {
      w.bursts.push({ x: m.x, y: m.y, t: 0 });
      w.lost += 1;
      setNote(why);
    };

    const step = (dt: number) => {
      for (const m of w.moons) {
        const [ax, ay] = accel(m.x, m.y);
        m.vx += ax * dt;
        m.vy += ay * dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        // count how far it has travelled around the planet
        const a = Math.atan2(m.y - CY, m.x - CX);
        let da = a - m.lastA;
        if (da > Math.PI) da -= Math.PI * 2;
        if (da < -Math.PI) da += Math.PI * 2;
        m.angle += da;
        m.lastA = a;
        const o = Math.floor(Math.abs(m.angle) / (Math.PI * 2));
        if (o > m.orbits) {
          m.orbits = o;
          if (o === 1) setNote("Orbit! That moon made it all the way around.");
          if (o === 10) setNote("Ten orbits. That one's here to stay.");
        }
      }
      const gone = new Set<Moon>();
      for (const m of w.moons) {
        const r = Math.hypot(m.x - CX, m.y - CY);
        if (r < PLANET_R + MOON_R) { gone.add(m); lose(m, "Crashed into the planet."); }
        else if (r > 1400) { gone.add(m); lose(m, "Escaped into deep space."); }
      }
      for (let i = 0; i < w.moons.length; i++) {
        for (let j = i + 1; j < w.moons.length; j++) {
          const a = w.moons[i], b = w.moons[j];
          if (!gone.has(a) && !gone.has(b) && Math.hypot(a.x - b.x, a.y - b.y) < MOON_R * 2) {
            gone.add(a); gone.add(b);
            lose(a, "Two moons collided.");
            w.lost += 1;
          }
        }
      }
      if (gone.size) w.moons = w.moons.filter((m) => !gone.has(m));
    };

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = colors.faint;
      for (const [x, y, s] of w.stars) ctx.fillRect(x, y, s, s);

      // trails
      for (const m of w.moons) {
        const t = m.trail;
        for (let i = 2; i < t.length; i += 2) {
          ctx.globalAlpha = (i / t.length) * (m.orbits > 0 ? 0.55 : 0.35);
          ctx.strokeStyle = m.orbits > 0 ? colors.accent : colors.muted;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(t[i - 2], t[i - 1]);
          ctx.lineTo(t[i], t[i + 1]);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;

      // planet: a hatched disc with a ring
      ctx.save();
      ctx.beginPath();
      ctx.arc(CX, CY, PLANET_R, 0, Math.PI * 2);
      ctx.fillStyle = colors.surface;
      ctx.fill();
      ctx.clip();
      ctx.strokeStyle = colors.line;
      ctx.lineWidth = 1;
      for (let k = -PLANET_R * 2; k < PLANET_R * 2; k += 5) {
        ctx.beginPath();
        ctx.moveTo(CX + k, CY - PLANET_R);
        ctx.lineTo(CX + k + PLANET_R * 2, CY + PLANET_R);
        ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = colors.fg;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(CX, CY, PLANET_R, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(CX, CY, PLANET_R * 1.7, PLANET_R * 0.42, -0.25, 0, Math.PI * 2);
      ctx.strokeStyle = colors.muted;
      ctx.stroke();

      // moons
      for (const m of w.moons) {
        ctx.beginPath();
        ctx.arc(m.x, m.y, MOON_R, 0, Math.PI * 2);
        ctx.fillStyle = m.orbits > 0 ? colors.accent : colors.fg;
        ctx.fill();
      }

      // impacts
      for (const b of w.bursts) {
        ctx.globalAlpha = 1 - b.t;
        ctx.strokeStyle = colors.fg;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 4 + b.t * 26, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // aiming: slingshot line + predicted path
      if (w.drag) {
        const d = w.drag;
        ctx.strokeStyle = colors.muted;
        ctx.setLineDash([2, 4]);
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.px, d.py);
        ctx.stroke();
        let [vx, vy] = launchVelocity();
        let x = d.x, y = d.y;
        ctx.strokeStyle = colors.accent;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let i = 0; i < 360; i++) {
          const dt = 1 / 120;
          const [ax, ay] = accel(x, y);
          vx += ax * dt; vy += ay * dt; x += vx * dt; y += vy * dt;
          if (Math.hypot(x - CX, y - CY) < PLANET_R) break;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(d.x, d.y, MOON_R, 0, Math.PI * 2);
        ctx.strokeStyle = colors.fg;
        ctx.stroke();
      }
    };

    let statTimer = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      acc += dt;
      while (acc >= STEP) { step(STEP); acc -= STEP; }
      for (const m of w.moons) {
        m.trail.push(m.x, m.y);
        if (m.trail.length > 360) m.trail.splice(0, 2);
      }
      for (const b of w.bursts) b.t += dt * 1.6;
      w.bursts = w.bursts.filter((b) => b.t < 1);
      draw();
      statTimer += dt;
      if (statTimer > 0.15) {
        statTimer = 0;
        const inOrbit = w.moons.filter((m) => m.orbits > 0).length;
        setStats({ inOrbit, flying: w.moons.length - inOrbit, lost: w.lost });
        if (inOrbit > bestRef.current) setBest(inOrbit);
      }
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      mq.removeEventListener("change", readColors);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
    };
  }, [setBest]);

  const clear = () => {
    world.current.moons = [];
    world.current.lost = 0;
    setNote("A clean sky.");
  };

  return (
    <div className="moon">
      <canvas ref={canvas} className="moon-canvas" aria-label="Space with a planet. Press, pull back and release to launch a moon." />
      <div className="moon-bar">
        <dl className="moon-stats mono">
          <div><dt>In orbit</dt><dd>{stats.inOrbit}</dd></div>
          <div><dt>Still deciding</dt><dd>{stats.flying}</dd></div>
          <div><dt>Lost</dt><dd>{stats.lost}</dd></div>
          <div><dt>Best</dt><dd>{best}</dd></div>
        </dl>
        <button type="button" className="button button-ghost button-sm" onClick={clear}>Clear the sky</button>
      </div>
      <p className="game-note mono" aria-live="polite">{note}</p>
    </div>
  );
}
