import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { tx } from "../../lib/i18n";
import { play } from "../../lib/sound";
import { drawSprite, Fx, label, loadSprites, theme, useCanvas, useLoop, usePointer, useRun, type Theme } from "../_kit";

loadSprites(["bobber", "fishside", "walker", "pier"]);
export const BEST_KEY = "gone-fishing:best";
const CASTS = 5;

type Phase = "aim" | "wait" | "bite" | "reel" | "result";

/** Cast, wait for a real bite (not the nibbles), strike in time, then reel without snapping the line. */
function Lake({ onEnd }: { onEnd: (grams: number, fish: number[]) => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const ptr = usePointer(wrap);
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const st = useRef({ phase: "aim" as Phase, meter: 0, t: 0, dist: 0, waitFor: 0, biteT: 0, nibble: 0, tension: 0.3, pull: 0, reel: 1, slack: 0, weight: 0, fish: [] as number[], over: false, bob: 0 });
  const key = useRef(false);
  const [hud, setHud] = useState({ phase: "aim" as Phase, tension: 0, reel: 1, fish: [] as number[] });

  useEffect(() => {
    T.current = theme(wrap.current); fx.el = canvas.current;
    const d = (v: boolean) => (e: KeyboardEvent) => { if (e.key === " ") { e.preventDefault(); key.current = v; if (v && !e.repeat) ptr.current.pressed = true; } };
    const a = d(true), b = d(false);
    window.addEventListener("keydown", a); window.addEventListener("keyup", b);
    return () => { window.removeEventListener("keydown", a); window.removeEventListener("keyup", b); };
  }, [wrap]);

  const next = (caught: number) => {
    const s = st.current;
    s.fish.push(caught);
    if (s.fish.length >= CASTS) { s.over = true; window.setTimeout(() => onEnd(s.fish.reduce((a, b) => a + b, 0), s.fish), 1200); }
    else window.setTimeout(() => { Object.assign(s, { phase: "aim", meter: 0, tension: 0.3, reel: 1, slack: 0 }); }, 1300);
    s.phase = "result";
  };

  useLoop(
    (dt) => {
      fx.update(dt);
      const s = st.current;
      if (!size.w || s.over) return;
      s.t += dt; s.bob += dt;
      const p = ptr.current, press = p.pressed, hold = p.down || key.current;
      p.pressed = false;
      if (s.phase === "aim") {
        s.meter = 0.5 - 0.5 * Math.cos(s.t * 2.4);
        if (press) { s.dist = s.meter; s.phase = "wait"; s.waitFor = 2 + Math.random() * 3.5; s.nibble = 0; play("whoosh"); }
      } else if (s.phase === "wait") {
        s.waitFor -= dt;
        s.nibble = Math.max(0, s.nibble - dt * 3);
        if (Math.random() < dt * 0.9) { s.nibble = 0.6; play("tick"); } // nibbles: don't strike yet
        if (press) { s.phase = "result"; fx.text(size.w * 0.5, size.h * 0.4, tx("Too early!", "Çok erken!"), "#e0603a", 18); play("thud"); next(0); }
        else if (s.waitFor <= 0) { s.phase = "bite"; s.biteT = 0.75; play("blip"); }
      } else if (s.phase === "bite") {
        s.biteT -= dt;
        if (press) { s.phase = "reel"; s.weight = Math.round(300 + s.dist * 1500 + Math.random() * 600); s.reel = 1; s.tension = 0.4; play("tap"); }
        else if (s.biteT <= 0) { fx.text(size.w * 0.5, size.h * 0.4, tx("It got away.", "Kaçtı."), "#e0603a", 18); play("thud"); next(0); }
      } else if (s.phase === "reel") {
        // the fish pulls in bursts; reeling raises the tension, slack lowers it
        s.pull = 0.5 + 0.5 * Math.sin(s.t * (2 + s.dist * 2)) * Math.sin(s.t * 0.7 + 1);
        s.tension += ((hold ? 0.55 : -0.5) + s.pull * 0.45 * (0.6 + s.dist)) * dt;
        s.tension = Math.max(0, s.tension);
        if (hold) s.reel -= dt * (0.16 - s.pull * 0.05);
        s.slack = s.tension < 0.12 ? s.slack + dt : 0;
        if (s.tension >= 1) { fx.shake(1); play("thud"); fx.text(size.w * 0.5, size.h * 0.4, tx("Snap!", "Koptu!"), "#e0603a", 22); next(0); }
        else if (s.slack > 2) { play("thud"); fx.text(size.w * 0.5, size.h * 0.4, tx("Too slack: it slipped off.", "Çok gevşek: kaçtı."), "#e0603a", 18); next(0); }
        else if (s.reel <= 0) { play("success"); fx.burst(size.w * 0.32, size.h * 0.55, T.current?.accent ?? "#888", 22, 170); fx.text(size.w * 0.32, size.h * 0.35, `${s.weight} g`, T.current?.accent ?? "#888", 22); next(s.weight); }
      }
      setHud({ phase: s.phase, tension: s.tension, reel: s.reel, fish: [...s.fish] });
    },
    () => {
      const c = ctx(), t = T.current, s = st.current;
      if (!c || !t || !size.w) return;
      c.clearRect(0, 0, size.w, size.h);
      const water = size.h * 0.45;
      c.fillStyle = t.dark ? "#12283c" : "#cfe3f2"; c.fillRect(0, water, size.w, size.h - water);
      c.strokeStyle = t.fg; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, water); c.lineTo(size.w, water); c.stroke();
      drawSprite(c, "pier", 70, water + 10, 200);
      drawSprite(c, "walker", 90, water - 52, 90);
      const rodTip = { x: 160, y: water - 110 };
      c.strokeStyle = "#6b4a2b"; c.lineWidth = 4; c.beginPath(); c.moveTo(100, water - 50); c.lineTo(rodTip.x, rodTip.y); c.stroke();
      if (s.phase === "aim") {
        const x = 200 + s.meter * (size.w - 280);
        c.setLineDash([3, 6]); c.strokeStyle = t.muted; c.lineWidth = 1.2; c.beginPath(); c.moveTo(rodTip.x, rodTip.y); c.quadraticCurveTo((rodTip.x + x) / 2, rodTip.y - 80, x, water); c.stroke(); c.setLineDash([]);
        label(c, tx("tap to cast", "atmak için dokun"), x, water - 18, t.accent, 12);
      } else if (s.phase !== "result" || s.reel < 1) {
        const far = 200 + s.dist * (size.w - 280);
        const bx = s.phase === "reel" ? 190 + (far - 190) * Math.max(0, s.reel) : far;
        const dip = s.phase === "bite" ? 14 : s.phase === "wait" ? s.nibble * 6 + Math.sin(s.bob * 2) * 2 : 6;
        c.strokeStyle = s.tension > 0.75 ? "#e0603a" : t.fg; c.lineWidth = 1;
        c.beginPath(); c.moveTo(rodTip.x, rodTip.y); c.quadraticCurveTo((rodTip.x + bx) / 2, rodTip.y + (s.phase === "reel" ? 40 - s.tension * 40 : 40), bx, water + dip - 10); c.stroke();
        drawSprite(c, "bobber", bx, water + dip, 30);
        if (s.phase === "reel") drawSprite(c, "fishside", bx + 10, water + 40 + Math.sin(s.t * 8) * 6, 64, Math.sin(s.t * 6) * 0.2);
        if (s.phase === "bite") label(c, "!", bx, water - 50, "#e0603a", 34, "center", 700);
      }
      fx.end(c, t);
    },
  );

  const say = {
    aim: tx("Tap (or Space) to cast: further out, bigger fish.", "Atmak için dokun (ya da boşluk): uzak, büyük balık demek."),
    wait: tx("Wait for a real bite. Little nibbles don't count: strike too early and it's gone.", "Gerçek vuruşu bekle. Küçük dokunuşlar sayılmaz: erken çekersen kaçar."),
    bite: tx("NOW! Tap to strike!", "ŞİMDİ! Çekmek için dokun!"),
    reel: tx("Hold to reel in. Watch the tension: let go when it gets too high, but don't leave the line slack.", "Sarmak için basılı tut. Gerginliğe dikkat: çok yükselince bırak, ama ipi gevşek de bırakma."),
    result: "",
  }[hud.phase];
  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Cast", "Atış")} <b>{Math.min(CASTS, hud.fish.length + 1)}</b> / {CASTS}</span><span>{hud.fish.map((g) => (g ? `${g}g` : "—")).join(" · ")}</span></div>
      <div className="kit-stage" ref={wrap}><canvas ref={canvas} /></div>
      {hud.phase === "reel" && <div className="kit-meter"><span className="mono">{tx("Tension", "Gerginlik")}</span><i style={{ transform: `scaleX(${Math.min(1, hud.tension)})` }} className={hud.tension > 0.75 ? "is-hot" : ""} /></div>}
      <p className="kit-note game-note mono" aria-live="polite">{say}</p>
    </div>
  );
}

export default function GoneFishing() {
  const run = useRun<number[]>("gone-fishing", BEST_KEY);
  if (run.end) {
    const n = run.end.extra?.filter(Boolean).length ?? 0;
    return (
      <Result
        slug="gone-fishing"
        eyebrow={run.end.newBest ? tx("Five casts · new best", "Beş atış · yeni rekor") : tx("Five casts", "Beş atış")}
        title={run.end.score >= 5000 ? tx("A heavy basket.", "Ağır bir sepet.") : n >= 3 ? tx("Dinner's sorted.", "Akşam yemeği hazır.") : tx("The fish won today.", "Bugün balıklar kazandı.")}
        stat={{ value: `${(run.end.score / 1000).toFixed(1)} kg`, label: tx(`${n} of 5 caught`, `5 atışta ${n} balık`) }}
        onReplay={run.replay}
        share={tx(`Doodad · Gone Fishing: ${(run.end.score / 1000).toFixed(1)} kg of fish.`, `Doodad · Balık Tut: ${(run.end.score / 1000).toFixed(1)} kg balık.`)}
      >
        <p className="lede">{tx(`Your best is ${(run.end.best / 1000).toFixed(1)} kg. Longer casts hook bigger fish, but they pull harder.`, `Rekorun ${(run.end.best / 1000).toFixed(1)} kg. Uzak atış büyük balık getirir, ama daha sert çeker.`)}</p>
      </Result>
    );
  }
  return <Lake key={run.key} onEnd={(g, fish) => run.finish(g, fish)} />;
}
