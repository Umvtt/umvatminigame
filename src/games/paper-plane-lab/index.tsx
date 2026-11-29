import { useCallback, useEffect, useRef, useState } from "react";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import { prefersReducedMotion } from "../../hooks/useReducedMotion";
import { markPlayed } from "../../lib/progress";
import { play } from "../../lib/sound";
import { drawSprite, loadSprites } from "../../lib/sprites";

loadSprites(["plane"]);
import { tx } from "../../lib/i18n";

export const BEST_KEY = "paper-plane-lab:best";
type Settings = { wing: number; nose: number; angle: number };
type Outcome = "glided" | "stalled" | "nosedived" | "looped";
type Flight = { dist: number; time: number; outcome: Outcome };

const W = 960;
const H = 420;
const GROUND = H - 46;
const LAUNCH_Y = 1.8; // metres above the ground

/**
 * A small side-view flight model. Lift and drag grow with speed and wing size; the nose
 * weight sets where the plane wants to point (light: nose up and stall, heavy: dive),
 * and there's a sweet spot in between that glides a long way.
 */
function makeFlight(s: Settings, power: number) {
  const area = 0.6 + s.wing * 0.9;
  const speed0 = 6 + power * 9;
  const trim = (0.6 - s.nose) * 7;
  const stab = 5 + s.nose * 9;
  const a0 = (s.angle * Math.PI) / 180;
  const st = { x: 0, y: LAUNCH_Y, vx: speed0 * Math.cos(a0), vy: speed0 * Math.sin(a0), th: a0, w: 0, t: 0, turned: 0, stalled: false, minPath: 0, done: false };
  const step = (dt: number) => {
    if (st.done) return;
    const v = Math.hypot(st.vx, st.vy);
    const path = Math.atan2(st.vy, st.vx);
    let a = st.th - path;
    a = Math.atan2(Math.sin(a), Math.cos(a));
    const stall = Math.abs(a) > 0.42;
    if (stall && st.t > 0.25) st.stalled = true;
    const cl = stall ? Math.sign(a) * 0.5 * Math.max(0, 1 - (Math.abs(a) - 0.42) * 1.5) : 4.2 * a + 0.25;
    const cd = 0.05 + 1.1 * a * a + (stall ? 0.4 : 0);
    const q = 0.06 * area * v * v;
    const L = q * cl, D = q * cd;
    const ux = st.vx / (v || 1), uy = st.vy / (v || 1);
    st.vx += (-D * ux - L * uy) * dt;
    st.vy += (-D * uy + L * ux - 9.81) * dt;
    st.x += st.vx * dt;
    st.y += st.vy * dt;
    const k = Math.min(1, v / 6);
    st.w += (-stab * a * k + trim * k - 2.2 * st.w) * dt * 6;
    st.th += st.w * dt;
    st.turned += st.w * dt;
    if (st.t > 0.3) st.minPath = Math.min(st.minPath, path);
    st.t += dt;
    if (st.y <= 0 || st.t > 30) { st.y = 0; st.done = true; }
  };
  const result = (): Flight => ({
    dist: Math.max(0, st.x),
    time: st.t,
    // good glides come down at ~15-22°, overweight noses plunge at ~30°
    outcome: Math.abs(st.turned) > Math.PI * 2 ? "looped" : st.minPath < -0.45 && !st.stalled ? "nosedived" : st.stalled ? "stalled" : "glided",
  });
  return { st, step, result };
}

type Verdict = Record<Outcome, { title: string; tip: string }>;
const VERDICT = (): Verdict => tx<Verdict>({
  glided: { title: "A clean glide.", tip: "Small changes to the nose weight make a big difference." },
  stalled: { title: "It stalled.", tip: "It pitched up, lost speed and dropped. Try a slightly heavier nose." },
  nosedived: { title: "Nosedive.", tip: "Too much weight up front. Lighten the nose or add some wing." },
  looped: { title: "It looped!", tip: "Fun, but not far. A heavier nose will keep it straight." },
}, {
  glided: { title: "Tertemiz bir süzülüş.", tip: "Burun ağırlığındaki küçük değişiklikler büyük fark yaratır." },
  stalled: { title: "Tutunamadı.", tip: "Burnu kalktı, hız kaybetti ve düştü. Burnu biraz daha ağır yap." },
  nosedived: { title: "Burun üstü çakıldı.", tip: "Önde fazla ağırlık var. Burnu hafiflet ya da kanadı büyüt." },
  looped: { title: "Takla attı!", tip: "Eğlenceli ama uzağa gitmedi. Daha ağır bir burun onu düz tutar." },
});

const label = (v: number, lo: string, hi: string) => (v < 0.34 ? lo : v > 0.66 ? hi : tx("Medium", "Orta"));

export default function PaperPlaneLab() {
  const [settings, setSettings] = useLocalStorage<Settings>("paper-plane-lab:settings", { wing: 0.5, nose: 0.5, angle: 15 });
  const [best, setBest] = useLocalStorage(BEST_KEY, 0);
  const [phase, setPhase] = useState<"ready" | "charging" | "flying" | "landed">("ready");
  const [power, setPower] = useState(0);
  const [flight, setFlight] = useState<Flight | null>(null);
  const [newBest, setNewBest] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const sim = useRef<ReturnType<typeof makeFlight> | null>(null);
  const trail = useRef<number[]>([]);
  const chargeStart = useRef(0);
  const powerRef = useRef(0);
  const raf = useRef(0);
  const bestRef = useRef(best);
  bestRef.current = best;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const counted = useRef(false);

  // ---------- drawing ----------
  const draw = useCallback(() => {
    const el = canvas.current;
    if (!el) return;
    const ctx = el.getContext("2d")!;
    const cs = getComputedStyle(el);
    const v = (n: string, f: string) => cs.getPropertyValue(n).trim() || f;
    const fg = v("--fg", "#eee"), muted = v("--muted", "#999"), faint = v("--faint", "#666"), accent = v("--game", "#8ec5e8"), bg = v("--bg", "#0b0b0c"), bg2 = v("--bg-2", "#111");
    const s = sim.current?.st;
    const scale = 14; // px per metre
    const px = s ? s.x : 0;
    const cam = Math.max(0, px * scale - W * 0.35);
    const toX = (m: number) => 60 + m * scale - cam;
    const toY = (m: number) => GROUND - m * scale * 3.2;

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
    sky.addColorStop(0, bg2);
    sky.addColorStop(1, bg);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, GROUND);
    // drifting clouds (parallax)
    ctx.strokeStyle = faint;
    ctx.lineWidth = 1;
    for (let i = 0; i < 6; i++) {
      const cx = ((i * 260 - cam * 0.3) % (W + 300) + W + 300) % (W + 300) - 150;
      const cy = 60 + (i % 3) * 46;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 46, 12, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 30, cy - 8, 30, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // ground with distance markers
    ctx.strokeStyle = muted;
    ctx.beginPath();
    ctx.moveTo(0, GROUND);
    ctx.lineTo(W, GROUND);
    ctx.stroke();
    ctx.font = "500 11px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    for (let m = 0; m <= 120; m += 5) {
      const x = toX(m);
      if (x < -20 || x > W + 20) continue;
      ctx.strokeStyle = faint;
      ctx.beginPath();
      ctx.moveTo(x, GROUND);
      ctx.lineTo(x, GROUND + (m % 10 === 0 ? 10 : 5));
      ctx.stroke();
      if (m % 10 === 0) { ctx.fillStyle = muted; ctx.fillText(`${m} m`, x, GROUND + 26); }
    }
    // best so far
    if (bestRef.current > 0) {
      const x = toX(bestRef.current);
      ctx.strokeStyle = accent;
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      ctx.moveTo(x, 40);
      ctx.lineTo(x, GROUND);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = accent;
      ctx.fillText(`${tx("best", "rekor")} ${bestRef.current.toFixed(1)} m`, x, 30);
    }
    // launch stand
    ctx.strokeStyle = muted;
    ctx.beginPath();
    ctx.moveTo(toX(0), GROUND);
    ctx.lineTo(toX(0), toY(LAUNCH_Y) + 6);
    ctx.stroke();
    // trail
    const t = trail.current;
    if (t.length > 2) {
      ctx.strokeStyle = accent;
      ctx.globalAlpha = 0.55;
      ctx.setLineDash([2, 5]);
      ctx.beginPath();
      ctx.moveTo(toX(t[0]), toY(t[1]));
      for (let i = 2; i < t.length; i += 2) ctx.lineTo(toX(t[i]), toY(t[i + 1]));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }
    // the plane
    const set = settingsRef.current;
    const x = toX(s ? s.x : 0), y = toY(s ? s.y : LAUNCH_Y);
    const th = s ? s.th : (set.angle * Math.PI) / 180;
    const len = 26 + set.wing * 10;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-th);
    // the pen-drawn plane; bigger wings draw a bit taller
    ctx.save();
    ctx.scale(1, 0.8 + set.wing * 0.45);
    if (!drawSprite(ctx, "plane", 0, 0, len * 2.3)) {
      ctx.fillStyle = bg2;
      ctx.beginPath();
      ctx.moveTo(len * 0.55, 0);
      ctx.lineTo(-len * 0.45, -len * 0.2);
      ctx.lineTo(-len * 0.45, len * 0.12);
      ctx.fill();
    }
    ctx.restore();
    // the paperclip on the nose shows its weight
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(len * 0.9, 0, 1.5 + set.nose * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // landing label
    if (s?.done) {
      ctx.fillStyle = fg;
      ctx.font = "500 13px 'JetBrains Mono', monospace";
      ctx.fillText(`${s.x.toFixed(1)} m`, x, y - 22);
    }
  }, []);

  // size the canvas once (and on theme change)
  useEffect(() => {
    const el = canvas.current!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    el.width = W * dpr;
    el.height = H * dpr;
    el.getContext("2d")!.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", draw);
    return () => { mq.removeEventListener("change", draw); cancelAnimationFrame(raf.current); };
  }, [draw]);

  // redraw the plane on the stand as settings change
  useEffect(() => { if (phase === "ready" || phase === "landed") draw(); }, [settings, phase, draw, best]);

  // ---------- throwing ----------
  const charge = () => {
    if (phase === "charging" || phase === "flying") return;
    sim.current = null;
    trail.current = [];
    setFlight(null);
    setNewBest(false);
    chargeStart.current = performance.now();
    setPhase("charging");
    play("tap");
    const tick = () => {
      // the power meter swings up and down until you let go
      const p = (performance.now() - chargeStart.current) / 1100;
      const val = prefersReducedMotion() ? 0.8 : 1 - Math.abs(((p % 2) + 2) % 2 - 1);
      powerRef.current = val;
      setPower(val);
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };

  const release = () => {
    if (phase !== "charging") return;
    cancelAnimationFrame(raf.current);
    const f = makeFlight(settingsRef.current, powerRef.current);
    sim.current = f;
    trail.current = [0, LAUNCH_Y];
    setPhase("flying");
    play("whoosh");
    if (!counted.current) { counted.current = true; markPlayed("paper-plane-lab"); }
    let last = performance.now();
    let acc = 0;
    let n = 0;
    const tick = (now: number) => {
      acc += Math.min(0.05, (now - last) / 1000);
      last = now;
      while (acc >= 1 / 240) { f.step(1 / 240); acc -= 1 / 240; if (++n % 12 === 0) trail.current.push(f.st.x, f.st.y); }
      draw();
      if (f.st.done) {
        const r = f.result();
        setFlight(r);
        setPhase("landed");
        const nb = r.dist > bestRef.current;
        setNewBest(nb && bestRef.current > 0);
        if (nb) setBest(+r.dist.toFixed(1));
        play(nb ? "chord" : r.outcome === "glided" ? "success" : "thud");
        draw();
        return;
      }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };

  const busy = phase === "charging" || phase === "flying";
  const set = (k: keyof Settings) => (e: React.ChangeEvent<HTMLInputElement>) => setSettings({ ...settings, [k]: Number(e.target.value) });

  return (
    <div className="ppl">
      <canvas ref={canvas} className="ppl-canvas" role="img" aria-label={flight ? tx(`The plane landed ${flight.dist.toFixed(1)} metres away.`, `Uçak ${flight.dist.toFixed(1)} metre öteye indi.`) : tx("A paper plane on a launch stand, ready to throw.", "Fırlatma rampasında atılmaya hazır bir kâğıt uçak.")} />

      <div className="ppl-console">
        <fieldset className="ppl-controls" disabled={busy}>
          <legend className="visually-hidden">{tx("Plane settings", "Uçak ayarları")}</legend>
          <label className="ppl-slider">
            <span className="mono">{tx("Wing size", "Kanat boyu")} <b>{label(settings.wing, tx("Small", "Küçük"), tx("Large", "Büyük"))}</b></span>
            <input type="range" min={0} max={1} step={0.05} value={settings.wing} onChange={set("wing")} />
          </label>
          <label className="ppl-slider">
            <span className="mono">{tx("Nose weight", "Burun ağırlığı")} <b>{label(settings.nose, tx("Light", "Hafif"), tx("Heavy", "Ağır"))}</b></span>
            <input type="range" min={0} max={1} step={0.05} value={settings.nose} onChange={set("nose")} />
          </label>
          <label className="ppl-slider">
            <span className="mono">{tx("Throw angle", "Atış açısı")} <b>{settings.angle}°</b></span>
            <input type="range" min={0} max={45} step={1} value={settings.angle} onChange={set("angle")} />
          </label>
        </fieldset>

        <div className="ppl-throw">
          <div className="ppl-meter" aria-hidden><i style={{ transform: `scaleY(${phase === "charging" ? power : 0})` }} /></div>
          <button
            type="button"
            className={`button button-lg ppl-throw-btn ${phase === "charging" ? "is-charging" : ""}`}
            disabled={phase === "flying"}
            onPointerDown={(e) => { if (e.button !== 0 && e.pointerType === "mouse") return; e.currentTarget.setPointerCapture(e.pointerId); charge(); }}
            onPointerUp={release}
            onPointerCancel={release}
            onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); charge(); } }}
            onKeyUp={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); release(); } }}
            onContextMenu={(e) => e.preventDefault()}
          >
            {phase === "charging" ? tx(`Power ${Math.round(power * 100)}%`, `Güç %${Math.round(power * 100)}`) : phase === "flying" ? tx("Flying…", "Uçuyor…") : tx("Hold to throw", "Atmak için basılı tut")}
          </button>
          <p className="mono ppl-hint">{tx("Hold, watch the meter, let go at the top.", "Basılı tut, göstergeyi izle, en tepede bırak.")}</p>
        </div>
      </div>

      <div className="ppl-result" aria-live="polite">
        {flight ? (
          <>
            <strong className="mono">{flight.dist.toFixed(1)} m</strong>
            <span className="ppl-verdict">{newBest ? tx("New best! ", "Yeni rekor! ") : ""}{VERDICT()[flight.outcome].title}</span>
            <span className="ppl-tip">{VERDICT()[flight.outcome].tip}</span>
          </>
        ) : (
          <span className="ppl-tip">{best > 0 ? tx(`Your best: ${best.toFixed(1)} m. Change something and throw again.`, `Rekorun: ${best.toFixed(1)} m. Bir şeyi değiştir ve tekrar at.`) : tx("Set up your plane, then throw it.", "Uçağını ayarla, sonra fırlat.")}</span>
        )}
      </div>
    </div>
  );
}
