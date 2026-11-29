import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { formatSeconds } from "../../lib/format";
import { tx } from "../../lib/i18n";
import { play } from "../../lib/sound";
import { drawSprite, Fx, label, loadSprites, theme, useCanvas, useLoop, useRun, type Theme } from "../_kit";

loadSprites(["pin", "art:lock"]);
export const BEST_KEY = "lockpick:best";
const LOCKS = 3, PINS = 5, PENALTY = 2;

/** Each pin bobs up and down. Press when its top is in the gold band to set it. A miss drops every pin. */
function Lock({ onEnd }: { onEnd: (time: number) => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const st = useRef({ lock: 0, pin: 0, ph: 0, t: 0, pen: 0, over: false, flash: 0 });
  const [hud, setHud] = useState({ lock: 0, pin: 0, t: 0, pen: 0 });
  const [msg, setMsg] = useState(() => tx("Press (or Space) when the moving pin's top is in the gold band.", "Hareket eden pimin tepesi altın bantta iken bas (ya da boşluk)."));

  useEffect(() => { T.current = theme(wrap.current); fx.el = canvas.current; }, [wrap]);
  const geo = () => {
    const w = Math.min(size.w * 0.8, 560), x0 = (size.w - w) / 2, gap = w / PINS;
    const shear = size.h * 0.4, travel = size.h * 0.32;
    return { x0, gap, shear, travel };
  };
  const pinY = (ph: number) => { const g = geo(); return g.shear + g.travel * (0.5 + 0.5 * Math.sin(ph)) - g.travel * 0.5; };
  const press = () => {
    const s = st.current;
    if (s.over) return;
    const g = geo(), y = pinY(s.ph), tol = Math.max(7, 16 - s.lock * 3 - s.pin);
    const x = g.x0 + g.gap * (s.pin + 0.5);
    if (Math.abs(y - g.shear) < tol) {
      s.pin++; play("tick"); fx.burst(x, g.shear, "#e2b648", 10, 120); s.ph = Math.random() * 6;
      if (s.pin >= PINS) {
        s.lock++; s.pin = 0; play("success"); fx.text(size.w / 2, size.h * 0.2, tx("Click! Open.", "Tık! Açıldı."), T.current?.accent ?? "#888", 20);
        setMsg(tx("Open! Next lock: faster pins, thinner band.", "Açıldı! Sıradaki kilit: daha hızlı pimler, daha ince bant."));
        if (s.lock >= LOCKS) { s.over = true; window.setTimeout(() => onEnd(s.t + s.pen), 900); }
      }
    } else {
      s.pin = 0; s.pen += PENALTY; play("thud"); fx.shake(0.6);
      setMsg(tx(`Missed: the pins drop. +${PENALTY}s`, `Kaçtı: pimler düştü. +${PENALTY} sn`));
    }
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); press(); } };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  });

  useLoop(
    (dt) => {
      fx.update(dt);
      const s = st.current;
      if (s.over || !size.w) return;
      s.t += dt;
      s.ph += dt * (1.6 + s.lock * 0.7 + s.pin * 0.25);
      setHud({ lock: s.lock, pin: s.pin, t: s.t + s.pen, pen: s.pen });
    },
    () => {
      const c = ctx(), t = T.current, s = st.current;
      if (!c || !t || !size.w) return;
      c.clearRect(0, 0, size.w, size.h);
      const g = geo(), tol = Math.max(7, 16 - s.lock * 3 - s.pin);
      c.globalAlpha = 0.18; drawSprite(c, "art:lock", size.w / 2, size.h / 2, Math.min(size.w, size.h) * 1.1); c.globalAlpha = 1;
      c.fillStyle = "rgba(226,182,72,0.35)"; c.fillRect(g.x0 - 10, g.shear - tol, g.gap * PINS + 20, tol * 2);
      c.setLineDash([6, 5]); c.strokeStyle = "#c99a2e"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(g.x0 - 20, g.shear); c.lineTo(g.x0 + g.gap * PINS + 20, g.shear); c.stroke(); c.setLineDash([]);
      for (let i = 0; i < PINS; i++) {
        const x = g.x0 + g.gap * (i + 0.5);
        const y = i < s.pin ? g.shear : i === s.pin && !s.over ? pinY(s.ph) : g.shear + g.travel * 0.5;
        const h = g.travel * 0.9;
        if (i === s.pin && !s.over) { c.fillStyle = t.soft; c.fillRect(x - g.gap * 0.4, g.shear - g.travel * 0.7, g.gap * 0.8, g.travel * 1.6); }
        drawSprite(c, "pin", x, y + h / 2, h);
      }
      label(c, `${tx("Lock", "Kilit")} ${Math.min(LOCKS, s.lock + 1)}/${LOCKS}`, 16, 20, t.muted, 12, "left");
      fx.end(c, t);
    },
  );

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Lock", "Kilit")} <b>{Math.min(LOCKS, hud.lock + 1)}</b> / {LOCKS} · {tx("pin", "pim")} {hud.pin + 1}/{PINS}</span><span>{formatSeconds(hud.t)}{hud.pen ? ` (+${hud.pen})` : ""}</span></div>
      <div className="kit-stage" ref={wrap} onPointerDown={(e) => { e.preventDefault(); press(); }}><canvas ref={canvas} /></div>
      <p className="kit-note game-note mono" aria-live="polite">{msg}</p>
    </div>
  );
}

export default function Lockpick() {
  const run = useRun("lockpick", BEST_KEY, false);
  if (run.end) {
    return (
      <Result
        slug="lockpick"
        eyebrow={run.end.newBest ? tx("Three locks open · new best", "Üç kilit açık · yeni rekor") : tx("Three locks open", "Üç kilit açık")}
        title={run.end.score < 25 ? tx("A master locksmith.", "Usta bir çilingir.") : run.end.score < 45 ? tx("Nimble fingers.", "Çevik parmaklar.") : tx("Patiently picked.", "Sabırla açıldı.")}
        stat={{ value: formatSeconds(run.end.score), label: tx("total time", "toplam süre") }}
        onReplay={run.replay}
        share={tx(`Doodad · Lockpick: three locks in ${formatSeconds(run.end.score)}.`, `Doodad · Kilit: üç kilit ${formatSeconds(run.end.score)} içinde.`)}
      >
        <p className="lede">{tx(`Your best is ${formatSeconds(run.end.best)}. Every miss adds ${PENALTY} seconds.`, `Rekorun ${formatSeconds(run.end.best)}. Her ıska ${PENALTY} saniye ekler.`)}</p>
      </Result>
    );
  }
  return <Lock key={run.key} onEnd={(time) => run.finish(+time.toFixed(1))} />;
}
