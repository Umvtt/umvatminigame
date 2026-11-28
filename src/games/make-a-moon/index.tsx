import { useEffect, useRef, useState } from "react";
import Roll from "../../components/Roll";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import { prefersReducedMotion } from "../../hooks/useReducedMotion";
import { markPlayed } from "../../lib/progress";
import { play } from "../../lib/sound";
import { tx } from "../../lib/i18n";

// Physics (unchanged from the original): a fixed logical space, scaled to fit the screen.
const PLANET_R = 34;
const MOON_R = 6;
const GM = 2.9e6; // a circular orbit 150px out takes ~7s
const PULL = 1.7; // launch speed (px/s) per px of slingshot pull
const MAX_SPEED = 620;
const MAX_MOONS = 14;
const STEP = 1 / 240;

/** Landscape on wide screens, portrait on phones. Same physics either way. */
const LAYOUTS = { wide: { W: 900, H: 560 }, tall: { W: 560, H: 720 } } as const;
type LayoutName = keyof typeof LAYOUTS;


/** Canvas colour helpers (canvas can't be trusted with color-mix()). */
type RGB = [number, number, number];
function toRGB(css: string): RGB {
  const ctx = document.createElement("canvas").getContext("2d")!;
  ctx.fillStyle = "#000";
  ctx.fillStyle = css;
  const v = ctx.fillStyle; // normalised to #rrggbb or rgba()
  if (v.startsWith("#")) return [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16)];
  const m = v.match(/\d+(\.\d+)?/g) ?? ["0", "0", "0"];
  return [Number(m[0]), Number(m[1]), Number(m[2])];
}
const rgba = ([r, g, b]: RGB, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

type Moon = { x: number; y: number; vx: number; vy: number; angle: number; lastA: number; orbits: number; trail: number[]; fade: number };
type Fx = { x: number; y: number; t: number; kind: "burst" | "pulse"; label?: string; parts?: [number, number][] };
type Forecast = "orbit" | "crash" | "escape";

export default function MakeAMoon() {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [best, setBest] = useLocalStorage("make-a-moon:best", 0);
  const [stats, setStats] = useState({ inOrbit: 0, flying: 0, lost: 0 });
  const [note, setNote] = useState(() => tx("Press anywhere in space, pull back, and let go.", "Uzayda herhangi bir yere bas, geri çek ve bırak."));
  const [layout, setLayout] = useState<LayoutName>("wide");
  const bestRef = useRef(best);
  bestRef.current = best;
  const clearRef = useRef<() => void>(() => {});

  // pick the layout from the available width (and switch if it changes a lot)
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setLayout(e.contentRect.width < 600 ? "tall" : "wide"));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const { W, H } = LAYOUTS[layout];
    const CX = W / 2, CY = H / 2;
    const el = canvas.current!;
    const ctx = el.getContext("2d")!;
    const reduced = prefersReducedMotion();
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let moons: Moon[] = [];
    let fx: Fx[] = [];
    let drag: null | { x: number; y: number; px: number; py: number; id: number } = null;
    let lost = 0;
    let countedPlay = false;
    let bg: HTMLCanvasElement | null = null;
    const stars = Array.from({ length: 110 }, (_, i) => ({ x: (i * 211.3) % W, y: (i * 97.7) % H, s: (i % 3) * 0.45 + 0.5, tw: i % 5 === 0 }));
    let c = { fg: [237, 237, 235] as RGB, muted: [139, 139, 144] as RGB, faint: [90, 90, 95] as RGB, accent: [121, 166, 255] as RGB, bg: [11, 11, 12] as RGB, bg2: [16, 16, 18] as RGB, dark: true };

    const accel = (x: number, y: number) => {
      const dx = x - CX, dy = y - CY;
      const r2 = dx * dx + dy * dy;
      const r = Math.sqrt(r2);
      const k = -GM / (r2 * r);
      return [dx * k, dy * k];
    };

    const readColors = () => {
      const s = getComputedStyle(el);
      const v = (n: string, f: RGB) => { const raw = s.getPropertyValue(n).trim(); return raw ? toRGB(raw) : f; };
      c = { fg: v("--fg", c.fg), muted: v("--muted", c.muted), faint: v("--faint", c.faint), accent: v("--game", c.accent), bg: v("--bg", c.bg), bg2: v("--bg-2", c.bg2), dark: window.matchMedia("(prefers-color-scheme: dark)").matches };
      bg = null; // rebuild the cached backdrop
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

    /** The static backdrop (sky, nebula, most stars) is drawn once and reused every frame. */
    const backdrop = () => {
      if (bg) return bg;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      bg = document.createElement("canvas");
      bg.width = W * dpr;
      bg.height = H * dpr;
      const b = bg.getContext("2d")!;
      b.scale(dpr, dpr);
      b.fillStyle = rgba(c.bg);
      b.fillRect(0, 0, W, H);
      const neb = b.createRadialGradient(W * 0.78, H * 0.22, 10, W * 0.78, H * 0.22, W * 0.6);
      neb.addColorStop(0, rgba(c.accent, c.dark ? 0.14 : 0.1));
      neb.addColorStop(1, rgba(c.accent, 0));
      b.fillStyle = neb;
      b.fillRect(0, 0, W, H);
      const neb2 = b.createRadialGradient(W * 0.15, H * 0.85, 10, W * 0.15, H * 0.85, W * 0.5);
      neb2.addColorStop(0, rgba(c.fg, 0.05));
      neb2.addColorStop(1, rgba(c.fg, 0));
      b.fillStyle = neb2;
      b.fillRect(0, 0, W, H);
      b.fillStyle = rgba(c.faint);
      for (const st of stars) if (!st.tw) b.fillRect(st.x, st.y, st.s, st.s);
      return bg;
    };

    const toWorld = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
    };
    const launchVelocity = () => {
      const d = drag!;
      let vx = (d.x - d.px) * PULL, vy = (d.y - d.py) * PULL;
      const s = Math.hypot(vx, vy);
      if (s > MAX_SPEED) { vx *= MAX_SPEED / s; vy *= MAX_SPEED / s; }
      return [vx, vy];
    };

    /** Simulate ahead to show where the moon will go and what will happen to it. */
    const predict = () => {
      let [vx, vy] = launchVelocity();
      let x = drag!.x, y = drag!.y;
      const pts: number[] = [x, y];
      let outcome: Forecast = "orbit";
      let swept = 0;
      let lastA = Math.atan2(y - CY, x - CX);
      for (let i = 0; i < 900; i++) {
        const dt = 1 / 120;
        const [ax, ay] = accel(x, y);
        vx += ax * dt; vy += ay * dt; x += vx * dt; y += vy * dt;
        const r = Math.hypot(x - CX, y - CY);
        if (r < PLANET_R + MOON_R) { outcome = "crash"; break; }
        if (r > 1400) { outcome = "escape"; break; }
        const a = Math.atan2(y - CY, x - CX);
        let da = a - lastA;
        if (da > Math.PI) da -= Math.PI * 2;
        if (da < -Math.PI) da += Math.PI * 2;
        swept += da; lastA = a;
        if (i < 420) pts.push(x, y);
        if (Math.abs(swept) > Math.PI * 2 && i > 420) break;
      }
      if (outcome === "orbit") {
        // bound but very elongated orbits that go far off-screen feel like escapes
        const [lvx, lvy] = launchVelocity();
        const r0 = Math.hypot(drag!.x - CX, drag!.y - CY);
        if ((lvx * lvx + lvy * lvy) / 2 - GM / r0 >= 0) outcome = "escape";
      }
      return { pts, outcome };
    };

    const onDown = (e: PointerEvent) => {
      if (drag) return;
      const [x, y] = toWorld(e);
      if (Math.hypot(x - CX, y - CY) < PLANET_R + MOON_R + 6) {
        setNote(tx("That's the planet. Start a little further out.", "Orası gezegen. Biraz daha dışarıdan başla."));
        return;
      }
      el.setPointerCapture(e.pointerId);
      drag = { x, y, px: x, py: y, id: e.pointerId };
      play("tap");
    };
    const onMove = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const [x, y] = toWorld(e);
      drag.px = x;
      drag.py = y;
    };
    const onUp = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const [vx, vy] = launchVelocity();
      const a = Math.atan2(drag.y - CY, drag.x - CX);
      moons.push({ x: drag.x, y: drag.y, vx, vy, angle: 0, lastA: a, orbits: 0, trail: [], fade: 1 });
      if (moons.length > MAX_MOONS) moons.shift();
      drag = null;
      play("whoosh");
      setNote(Math.hypot(vx, vy) < 20 ? tx("That one just… dropped.", "Bu öylece… düştü.") : tx("Launched. Watch it go.", "Fırlatıldı. İzle."));
      if (!countedPlay) { countedPlay = true; markPlayed("make-a-moon"); }
    };
    const onCancel = () => { drag = null; };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onCancel);

    const burst = (x: number, y: number, why: string) => {
      fx.push({ x, y, t: 0, kind: "burst", parts: Array.from({ length: 9 }, (_, i) => [Math.cos(i * 0.7 + Math.random()) * (40 + Math.random() * 50), Math.sin(i * 0.7 + Math.random()) * (40 + Math.random() * 50)]) });
      lost += 1;
      setNote(why);
      play("thud");
    };

    const step = (dt: number) => {
      for (const m of moons) {
        const [ax, ay] = accel(m.x, m.y);
        m.vx += ax * dt;
        m.vy += ay * dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        const a = Math.atan2(m.y - CY, m.x - CX);
        let da = a - m.lastA;
        if (da > Math.PI) da -= Math.PI * 2;
        if (da < -Math.PI) da += Math.PI * 2;
        m.angle += da;
        m.lastA = a;
        const o = Math.floor(Math.abs(m.angle) / (Math.PI * 2));
        if (o > m.orbits) {
          m.orbits = o;
          if (o === 1 || o === 5 || o === 10) {
            fx.push({ x: m.x, y: m.y, t: 0, kind: "pulse", label: o === 1 ? tx("Orbit", "Yörünge") : o === 10 ? tx("Stable", "Kararlı") : tx(`${o} orbits`, `${o} tur`) });
            play(o === 1 ? "success" : "milestone");
            if (o === 1) setNote(tx("Orbit! That moon made it all the way around.", "Yörünge! Bu ay tam bir tur attı."));
            if (o === 10) setNote(tx("Ten orbits. That one's here to stay.", "On tur. Bu ay artık kalıcı."));
          }
        }
      }
      const gone = new Set<Moon>();
      for (const m of moons) {
        const r = Math.hypot(m.x - CX, m.y - CY);
        if (r < PLANET_R + MOON_R) { gone.add(m); burst(m.x, m.y, tx("Crashed into the planet.", "Gezegene çarptı.")); }
        else if (r > 1400) { gone.add(m); lost += 1; setNote(tx("Escaped into deep space.", "Derin uzaya kaçtı.")); }
      }
      for (let i = 0; i < moons.length; i++) {
        for (let j = i + 1; j < moons.length; j++) {
          const a = moons[i], b = moons[j];
          if (!gone.has(a) && !gone.has(b) && Math.hypot(a.x - b.x, a.y - b.y) < MOON_R * 2) {
            gone.add(a); gone.add(b);
            burst((a.x + b.x) / 2, (a.y + b.y) / 2, tx("Two moons collided.", "İki ay çarpıştı."));
            lost += 1;
          }
        }
      }
      if (gone.size) moons = moons.filter((m) => !gone.has(m));
    };

    const disc = (x: number, y: number, r: number, color: RGB, light: RGB) => {
      const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
      g.addColorStop(0, rgba(light));
      g.addColorStop(1, rgba(color));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };

    const ringPath = (front: boolean) => {
      ctx.beginPath();
      ctx.ellipse(CX, CY, PLANET_R * 1.75, PLANET_R * 0.42, -0.25, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
      ctx.strokeStyle = rgba(c.fg, 0.45);
      ctx.lineWidth = 1.2;
      ctx.stroke();
    };

    const draw = (now: number) => {
      ctx.drawImage(backdrop(), 0, 0, W, H);
      if (!reduced) {
        ctx.fillStyle = rgba(c.fg);
        for (const st of stars) {
          if (!st.tw) continue;
          ctx.globalAlpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(now / 900 + st.x));
          ctx.fillRect(st.x, st.y, st.s + 0.4, st.s + 0.4);
        }
        ctx.globalAlpha = 1;
      }

      // trails, drawn in a few alpha bands (cheap and smooth)
      for (const m of moons) {
        const t = m.trail;
        const n = t.length / 2;
        if (n < 2) continue;
        const bands = 6;
        ctx.lineWidth = m.orbits > 0 ? 1.4 : 1;
        ctx.strokeStyle = rgba(m.orbits > 0 ? c.accent : c.muted);
        for (let b = 0; b < bands; b++) {
          const from = Math.floor((b / bands) * (n - 1)), to = Math.floor(((b + 1) / bands) * (n - 1));
          ctx.globalAlpha = ((b + 1) / bands) * 0.6 * m.fade;
          ctx.beginPath();
          ctx.moveTo(t[from * 2], t[from * 2 + 1]);
          for (let k = from + 1; k <= to; k++) ctx.lineTo(t[k * 2], t[k * 2 + 1]);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;

      // planet: glow, back of ring, lit sphere, front of ring
      const glow = ctx.createRadialGradient(CX, CY, PLANET_R * 0.8, CX, CY, PLANET_R * 2.2);
      glow.addColorStop(0, rgba(c.accent, 0.22));
      glow.addColorStop(1, rgba(c.accent, 0));
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(CX, CY, PLANET_R * 2.2, 0, Math.PI * 2);
      ctx.fill();
      ringPath(false);
      disc(CX, CY, PLANET_R, mix(c.bg2, c.accent, c.dark ? 0.22 : 0.35), mix(c.fg, c.accent, 0.55));
      // night side
      const shade = ctx.createLinearGradient(CX - PLANET_R, CY - PLANET_R, CX + PLANET_R, CY + PLANET_R);
      shade.addColorStop(0.45, "rgba(0,0,0,0)");
      shade.addColorStop(1, c.dark ? "rgba(0,0,0,0.55)" : "rgba(0,0,0,0.25)");
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.arc(CX, CY, PLANET_R, 0, Math.PI * 2);
      ctx.fill();
      ringPath(true);

      // moons
      for (const m of moons) {
        ctx.globalAlpha = m.fade;
        if (m.orbits > 0) {
          const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, MOON_R * 3);
          g.addColorStop(0, rgba(c.accent, 0.35));
          g.addColorStop(1, rgba(c.accent, 0));
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(m.x, m.y, MOON_R * 3, 0, Math.PI * 2);
          ctx.fill();
        }
        disc(m.x, m.y, MOON_R, m.orbits > 0 ? c.accent : c.muted, c.fg);
      }
      ctx.globalAlpha = 1;

      // effects
      for (const f of fx) {
        const k = f.t;
        if (f.kind === "burst") {
          ctx.fillStyle = rgba(c.fg);
          ctx.globalAlpha = 1 - k;
          for (const [dx, dy] of f.parts ?? []) ctx.fillRect(f.x + dx * k, f.y + dy * k, 2, 2);
          ctx.strokeStyle = rgba(c.fg);
          ctx.beginPath();
          ctx.arc(f.x, f.y, 4 + k * 26, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.strokeStyle = rgba(c.accent);
          ctx.globalAlpha = 1 - k;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(f.x, f.y, MOON_R + k * 30, 0, Math.PI * 2);
          ctx.stroke();
          if (f.label) {
            ctx.fillStyle = rgba(c.accent);
            ctx.font = "500 12px 'JetBrains Mono', monospace";
            ctx.textAlign = "center";
            ctx.fillText(f.label.toLocaleUpperCase(tx("en", "tr")), f.x, f.y - 16 - k * 18);
          }
        }
        ctx.globalAlpha = 1;
        ctx.lineWidth = 1;
      }

      // aiming: elastic band, launch arrow, predicted path and what will happen
      if (drag) {
        const d = drag;
        ctx.strokeStyle = rgba(c.muted);
        ctx.setLineDash([2, 4]);
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.px, d.py);
        ctx.stroke();
        ctx.setLineDash([]);
        const { pts, outcome } = predict();
        const tone = rgba(outcome === "orbit" ? c.accent : c.muted);
        ctx.strokeStyle = tone;
        ctx.setLineDash([3, 5]);
        const n = pts.length / 2;
        for (let b = 0; b < 4; b++) {
          const from = Math.floor((b / 4) * (n - 1)), to = Math.floor(((b + 1) / 4) * (n - 1));
          ctx.globalAlpha = 1 - b * 0.22;
          ctx.beginPath();
          ctx.moveTo(pts[from * 2], pts[from * 2 + 1]);
          for (let k = from + 1; k <= to; k++) ctx.lineTo(pts[k * 2], pts[k * 2 + 1]);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
        disc(d.x, d.y, MOON_R, c.fg, c.fg);
        const label = outcome === "orbit" ? tx("Looks like an orbit", "Yörüngeye girecek") : outcome === "crash" ? tx("Will crash", "Çarpacak") : tx("Will escape", "Kaçacak");
        ctx.font = "500 12px 'JetBrains Mono', monospace";
        ctx.textAlign = d.x > W - 160 ? "right" : "left";
        ctx.fillStyle = tone;
        ctx.fillText(label.toLocaleUpperCase(tx("en", "tr")), d.x + (d.x > W - 160 ? -14 : 14), d.y - 14);
      }
    };

    let statTimer = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      acc += dt;
      while (acc >= STEP) { step(STEP); acc -= STEP; }
      for (const m of moons) {
        m.trail.push(m.x, m.y);
        if (m.trail.length > 420) m.trail.splice(0, 2);
      }
      for (const f of fx) f.t += dt * (f.kind === "pulse" ? 0.9 : 1.6);
      fx = reduced ? [] : fx.filter((f) => f.t < 1);
      // fading out after "clear the sky"
      for (const m of moons) if (m.fade < 1) m.fade -= dt * 3;
      moons = moons.filter((m) => m.fade > 0);
      draw(now);
      statTimer += dt;
      if (statTimer > 0.15) {
        statTimer = 0;
        const inOrbit = moons.filter((m) => m.orbits > 0 && m.fade === 1).length;
        setStats({ inOrbit, flying: moons.filter((m) => m.fade === 1).length - inOrbit, lost });
        if (inOrbit > bestRef.current) {
          setBest(inOrbit);
          if (inOrbit > 1) setNote(tx(`New record: ${inOrbit} moons in orbit at once.`, `Yeni rekor: aynı anda ${inOrbit} ay yörüngede.`));
        }
      }
    };
    raf = requestAnimationFrame(frame);

    clearRef.current = () => {
      if (!moons.length) return;
      for (const m of moons) m.fade = 0.999;
      lost = 0;
      play("whoosh");
      setNote("A clean sky.");
    };

    return () => {
      cancelAnimationFrame(raf);
      mq.removeEventListener("change", readColors);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onCancel);
    };
  }, [layout, setBest]);

  return (
    <div className={`moon is-${layout}`} ref={wrap}>
      <canvas
        ref={canvas}
        className={`moon-canvas is-${layout}`}
        role="img"
        aria-label={tx("Space with a planet in the middle. Press, pull back and release to launch a moon.", "Ortasında bir gezegen olan uzay. Ay fırlatmak için bas, geri çek ve bırak.")}
      />
      <div className="moon-bar">
        <dl className="moon-stats">
          <div className="is-orbit"><dt className="mono">{tx("In orbit", "Yörüngede")}</dt><dd className="mono"><Roll value={stats.inOrbit} /></dd></div>
          <div><dt className="mono">{tx("Flying", "Uçuşta")}</dt><dd className="mono"><Roll value={stats.flying} /></dd></div>
          <div><dt className="mono">{tx("Lost", "Kayıp")}</dt><dd className="mono"><Roll value={stats.lost} /></dd></div>
          <div><dt className="mono">{tx("Best", "Rekor")}</dt><dd className="mono"><Roll value={best} /></dd></div>
        </dl>
        <button type="button" className="button button-ghost button-sm" onClick={() => clearRef.current()} disabled={stats.inOrbit + stats.flying === 0}>{tx("Clear the sky", "Gökyüzünü temizle")}</button>
      </div>
      <p className="game-note mono" aria-live="polite">{note}</p>
    </div>
  );
}
