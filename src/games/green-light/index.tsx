import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { tx } from "../../lib/i18n";
import { markPlayed } from "../../lib/progress";
import { play } from "../../lib/sound";
import { circle, drawSprite, drawSpriteRect, Fx, ink, label, loadSprites, readBest, saveBest, theme, useCanvas, useLoop, usePointer, type Theme } from "../_kit";

loadSprites(["car-a", "car-b", "car-c", "trafficlight"]);

export const BEST_KEY = "green-light:best";
const ROAD = 64;
const CAR_L = 34, CAR_W = 18;
const MAX_QUEUE = 7;

type Dir = "E" | "W" | "S" | "N";
type Car = { dir: Dir; s: number; v: number; color: number; gone: boolean; passed: boolean };

/** Two traffic lights: tap a road to switch its light. Keep cars moving without a crash. */
function Junction({ onEnd }: { onEnd: (passed: number, why: "crash" | "jam") => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const ptr = usePointer(wrap);
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const accent = () => T.current?.accent ?? "#888";
  const cars = useRef<Car[]>([]);
  const green = useRef({ h: true, v: false });
  const clock = useRef(0);
  const nextSpawn = useRef(2);
  const [passed, setPassed] = useState(0);
  const [crashes, setCrashes] = useState(0);
  const [, setTick] = useState(0);
  const over = useRef(false);
  const boom = useRef<{ x: number; y: number; t: number } | null>(null);

  useEffect(() => {
    T.current = theme(wrap.current);
    fx.el = canvas.current;
    const k = (e: KeyboardEvent) => {
      if (e.key === "h" || e.key === "ArrowLeft" || e.key === "ArrowRight") { green.current.h = !green.current.h; setTick((n) => n + 1); play("tick"); }
      if (e.key === "v" || e.key === "ArrowUp" || e.key === "ArrowDown") { green.current.v = !green.current.v; setTick((n) => n + 1); play("tick"); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [wrap]);

  // a car's position along its road: s = distance travelled from its entry edge
  const geo = (c: Car) => {
    const cx = size.w / 2, cy = size.h / 2, lane = ROAD / 4;
    switch (c.dir) {
      case "E": return { x: c.s - CAR_L, y: cy + lane, horiz: true };
      case "W": return { x: size.w - c.s + CAR_L, y: cy - lane, horiz: true };
      case "S": return { x: cx - lane, y: c.s - CAR_L, horiz: false };
      default: return { x: cx + lane, y: size.h - c.s + CAR_L, horiz: false };
    }
  };
  const len = (d: Dir) => (d === "E" || d === "W" ? size.w : size.h);
  const stopAt = (d: Dir) => len(d) / 2 - ROAD / 2 - 6; // front bumper stops here

  useLoop(
    (dt) => {
      fx.update(dt);
      if (!size.w || over.current) return;
      clock.current += dt;
      const p = ptr.current;
      if (p.pressed) {
        p.pressed = false;
        const onH = Math.abs(p.y - size.h / 2) < ROAD / 2 + 20, onV = Math.abs(p.x - size.w / 2) < ROAD / 2 + 20;
        if (onH && !onV) green.current.h = !green.current.h;
        else if (onV && !onH) green.current.v = !green.current.v;
        play("tick"); setTick((n) => n + 1);
      }
      // more cars as time goes on
      nextSpawn.current -= dt;
      if (nextSpawn.current <= 0) {
        const dirs: Dir[] = ["E", "W", "S", "N"];
        const d = dirs[Math.floor(Math.random() * 4)];
        if (!cars.current.some((c) => c.dir === d && c.s < CAR_L * 1.6)) cars.current.push({ dir: d, s: 0, v: 90, color: Math.floor(Math.random() * 3), gone: false, passed: false });
        nextSpawn.current = Math.max(0.5, 2.2 - clock.current / 45) * (0.7 + Math.random() * 0.6);
      }
      for (const c of cars.current) {
        const horiz = c.dir === "E" || c.dir === "W";
        const isGreen = horiz ? green.current.h : green.current.v;
        const stop = stopAt(c.dir);
        let limit = Infinity;
        if (!isGreen && c.s <= stop + 1) limit = stop;
        const ahead = cars.current.filter((o) => o.dir === c.dir && o.s > c.s && !o.gone).sort((a, b) => a.s - b.s)[0];
        if (ahead) limit = Math.min(limit, ahead.s - CAR_L - 8);
        const want = limit - c.s < 50 ? 0 : 110;
        c.v += (want - c.v) * Math.min(1, dt * 4);
        c.s = Math.min(limit === Infinity ? c.s + c.v * dt : Math.max(c.s, Math.min(limit, c.s + c.v * dt)), c.s + c.v * dt);
        if (!c.passed && c.s > len(c.dir) / 2 + ROAD / 2 + CAR_L) { c.passed = true; setPassed((n) => n + 1); { const p = geo(c); fx.text(p.x, p.y - 18, "+1", accent(), 12); } }
        if (c.s > len(c.dir) + CAR_L * 2) c.gone = true;
      }
      cars.current = cars.current.filter((c) => !c.gone);
      // crashes: two cars from crossing roads overlap in the junction
      const box = (c: Car) => { const g = geo(c); return g.horiz ? { x: g.x - (c.dir === "W" ? CAR_L : 0), y: g.y - CAR_W / 2, w: CAR_L, h: CAR_W } : { x: g.x - CAR_W / 2, y: g.y - (c.dir === "N" ? CAR_L : 0), w: CAR_W, h: CAR_L }; };
      const hs = cars.current.filter((c) => c.dir === "E" || c.dir === "W"), vs = cars.current.filter((c) => c.dir === "S" || c.dir === "N");
      for (const a of hs) for (const b of vs) {
        const A = box(a), B = box(b);
        if (A.x < B.x + B.w && B.x < A.x + A.w && A.y < B.y + B.h && B.y < A.y + A.h) {
          a.gone = b.gone = true;
          boom.current = { x: (A.x + B.x) / 2 + 10, y: (A.y + B.y) / 2 + 10, t: 1 };
          fx.shake(1); fx.burst(boom.current.x, boom.current.y, "#ff5a4f", 14, 180);
          play("thud");
          setCrashes((n) => {
            if (n + 1 >= 3) { over.current = true; window.setTimeout(() => onEnd(passed, "crash"), 800); }
            return n + 1;
          });
        }
      }
      // a jam: one road backs up too far
      for (const d of ["E", "W", "S", "N"] as Dir[]) {
        const cap = Math.min(MAX_QUEUE, Math.floor(stopAt(d) / (CAR_L + 8)) - 1);
        if (cars.current.filter((c) => c.dir === d && c.v < 5).length >= cap && !over.current) { over.current = true; play("thud"); window.setTimeout(() => onEnd(passed, "jam"), 800); }
      }
      if (boom.current) boom.current.t -= dt;
    },
    () => {
      const g = ctx(), t = T.current;
      if (!g || !t || !size.w) return;
      const cx = size.w / 2, cy = size.h / 2;
      g.clearRect(0, 0, size.w, size.h);
      const asphalt = t.dark ? "#26292f" : "#d7d8d4";
      ink(g, t, () => g.rect(-4, cy - ROAD / 2, size.w + 8, ROAD), asphalt, 1.6);
      ink(g, t, () => g.rect(cx - ROAD / 2, -4, ROAD, size.h + 8), asphalt, 1.6);
      g.fillStyle = asphalt; g.fillRect(cx - ROAD / 2 + 1, cy - ROAD / 2 + 1, ROAD - 2, ROAD - 2);
      g.setLineDash([10, 10]); g.strokeStyle = t.muted; g.lineWidth = 1.4; g.beginPath();
      g.moveTo(0, cy); g.lineTo(cx - ROAD / 2, cy); g.moveTo(cx + ROAD / 2, cy); g.lineTo(size.w, cy);
      g.moveTo(cx, 0); g.lineTo(cx, cy - ROAD / 2); g.moveTo(cx, cy + ROAD / 2); g.lineTo(cx, size.h); g.stroke(); g.setLineDash([]);
      for (const c of cars.current) {
        const p = geo(c);
        const fill = [t.accent, t.surface, t.soft][c.color];
        g.save(); g.translate(p.x, p.y);
        if (!p.horiz) g.rotate(Math.PI / 2);
        const flip = c.dir === "W" || c.dir === "N" ? -1 : 1;
        g.scale(flip, 1);
        if (!drawSpriteRect(g, ["car-a", "car-b", "car-c"][c.color], -CAR_L * 0.07, -CAR_W * 0.9, CAR_L * 1.14, CAR_W * 1.8)) {
          ink(g, t, () => g.roundRect(0, -CAR_W / 2, CAR_L, CAR_W, 5), fill, 1.5);
          ink(g, t, () => g.roundRect(CAR_L * 0.55, -CAR_W / 2 + 3, 8, CAR_W - 6, 2), t.fg, 1);
        }
        g.restore();
      }
      // the two lights
      const light = (x: number, y: number, on: boolean, tag: string) => {
        if (!drawSprite(g, "trafficlight", x, y, 66)) ink(g, t, () => g.roundRect(x - 13, y - 22, 26, 44, 7), t.fg, 1.4);
        g.fillStyle = on ? "#3a3a3a" : "#ff5a4f"; g.beginPath(); circle(g, x, y - 13, 7); g.fill();
        g.fillStyle = on ? "#46e07f" : "#3a3a3a"; g.beginPath(); circle(g, x, y + 13, 7); g.fill();
        label(g, tag, x, y + 34, t.muted, 10);
      };
      light(cx - ROAD / 2 - 40, cy - ROAD / 2 - 34, green.current.h, "↔");
      light(cx + ROAD / 2 + 34, cy - ROAD / 2 - 40, green.current.v, "↕");
      if (boom.current && boom.current.t > 0) {
        g.globalAlpha = boom.current.t; g.strokeStyle = "#ff5a4f"; g.lineWidth = 2;
        for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, r1 = 10, r2 = 28 * (1.4 - boom.current.t); g.beginPath(); g.moveTo(boom.current.x + Math.cos(a) * r1, boom.current.y + Math.sin(a) * r1); g.lineTo(boom.current.x + Math.cos(a) * r2, boom.current.y + Math.sin(a) * r2); g.stroke(); }
        g.globalAlpha = 1;
      }
      if (T.current) fx.end(g, T.current);
    },
  );

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Cars through", "Geçen araba")} <b>{passed}</b></span><span>{tx("Crashes", "Kaza")} {"✕".repeat(crashes)}{"·".repeat(Math.max(0, 3 - crashes))}</span></div>
      <div className="kit-stage" ref={wrap}><canvas ref={canvas} /></div>
      <p className="kit-note game-note mono">{tx("Tap a road to switch its light (or H and V). Both green means trouble. Don't let any road back up.", "Işığını değiştirmek için yola dokun (ya da H ve V). İkisi birden yeşilse dert çıkar. Hiçbir yol tıkanmasın.")}</p>
    </div>
  );
}

export default function GreenLight() {
  const [key, setKey] = useState(0);
  const [end, setEnd] = useState<{ n: number; why: "crash" | "jam"; nb: boolean } | null>(null);
  if (end) {
    return (
      <Result
        slug="green-light"
        eyebrow={end.why === "crash" ? (end.nb ? tx("Three crashes · new best", "Üç kaza · yeni rekor") : tx("Three crashes", "Üç kaza")) : (end.nb ? tx("Gridlock · new best", "Tıkanıklık · yeni rekor") : tx("Gridlock", "Tıkanıklık"))}
        title={end.n >= 80 ? tx("A traffic legend.", "Trafik efsanesi.") : end.n >= 35 ? tx("Smooth operator.", "Akıcı yönetim.") : tx("Rush hour won.", "Trafik kazandı.")}
        stat={{ value: String(end.n), label: tx("cars through", "araba geçti") }}
        onReplay={() => { setEnd(null); setKey(key + 1); }}
        share={tx(`Doodad · Green Light: I got ${end.n} cars through the junction.`, `Doodad · Yeşil Işık: kavşaktan ${end.n} araba geçirdim.`)}
      >
        <p className="lede">{tx(`Your best is ${readBest(BEST_KEY)}. Cars come faster the longer you last.`, `Rekorun ${readBest(BEST_KEY)}. Dayandıkça arabalar daha sık geliyor.`)}</p>
      </Result>
    );
  }
  return <Junction key={key} onEnd={(n, why) => { const nb = saveBest(BEST_KEY, n); markPlayed("green-light"); play(nb ? "chord" : "reveal"); setEnd({ n, why, nb }); }} />;
}
