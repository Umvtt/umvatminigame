import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { tx } from "../../lib/i18n";
import { markPlayed } from "../../lib/progress";
import { play } from "../../lib/sound";
import { drawSprite, ink, label, lerp, loadSprites, readBest, saveBest, theme, useCanvas, useLoop, usePointer, type Theme } from "../_kit";

loadSprites(["teapot", "kettle"]);

export const BEST_KEY = "pour-the-tea:best";
const GLASSES = 6;
const LINE = 0.86; // fill line, as a share of the glass height

type Order = { strength: number; en: string; tr: string };
const ORDERS: Order[] = [
  { strength: 0.55, en: "Strong (dark)", tr: "Demli (koyu)" },
  { strength: 0.4, en: "Just right", tr: "Tavşan kanı" },
  { strength: 0.25, en: "Light", tr: "Açık" },
];

/** Glass width at height h (0 = bottom, 1 = rim): a tulip with a narrow waist. */
const width = (h: number) => 0.62 + 0.38 * Math.abs(Math.cos(h * Math.PI * 1.05 + 0.2)) * (0.75 + h * 0.35);

const teaColor = (f: number, dark: boolean) => {
  const water = dark ? [60, 70, 80] : [232, 238, 240];
  const tea = [120, 26, 8];
  const k = Math.min(1, f / 0.55);
  return `rgb(${water.map((w, i) => Math.round(lerp(w, tea[i], k))).join(",")})`;
};

function Counter({ glass, onServed }: { glass: number; onServed: (level: number, strength: number) => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const ptr = usePointer(wrap);
  const T = useRef<Theme | null>(null);
  const st = useRef({ tea: 0, water: 0, phase: "tea" as "tea" | "water" | "done", pouring: false, t: 0 });
  const key = useRef(false);
  const [phase, setPhase] = useState<"tea" | "water" | "done">("tea");

  useEffect(() => {
    T.current = theme(wrap.current);
    const dn = (e: KeyboardEvent) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); key.current = true; } };
    const up = (e: KeyboardEvent) => { if (e.key === " " || e.key === "Enter") key.current = false; };
    window.addEventListener("keydown", dn); window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", dn); window.removeEventListener("keyup", up); };
  }, [wrap]);

  const level = () => st.current.tea + st.current.water;

  useLoop(
    (dt) => {
      const s = st.current;
      if (s.phase === "done") return;
      s.t += dt;
      const holding = ptr.current.down || key.current;
      if (holding && !s.pouring) { s.pouring = true; play("tap"); }
      if (holding) {
        // later glasses come from a shakier teapot
        const shake = glass >= 3 ? 1 + 0.45 * Math.sin(s.t * 7) : 1;
        const flow = (s.phase === "tea" ? 0.16 : 0.24) * shake * dt;
        const h = level();
        const add = flow / width(h); // narrow waist: the level rises faster there
        if (s.phase === "tea") s.tea += add; else s.water += add;
      }
      if (!holding && s.pouring) {
        s.pouring = false;
        if (s.phase === "tea") { s.phase = "water"; setPhase("water"); }
        else { s.phase = "done"; setPhase("done"); window.setTimeout(() => onServed(level(), s.tea / Math.max(0.01, level())), 900); }
      }
      if (level() >= 1.02 && s.phase !== "done") { s.phase = "done"; setPhase("done"); play("thud"); window.setTimeout(() => onServed(level(), s.tea / level()), 900); }
    },
    () => {
      const c = ctx(), t = T.current, s = st.current;
      if (!c || !t || !size.w) return;
      c.clearRect(0, 0, size.w, size.h);
      const gh = Math.min(size.h * 0.62, 280), gw = gh * 0.46;
      const cx = size.w / 2, bottom = size.h - 70, top = bottom - gh;
      const path = () => {
        const N = 30;
        for (let i = 0; i <= N; i++) { const h = i / N; const x = cx - (gw / 2) * width(h); i ? c.lineTo(x, bottom - h * gh) : c.moveTo(x, bottom - h * gh); }
        for (let i = N; i >= 0; i--) { const h = i / N; c.lineTo(cx + (gw / 2) * width(h), bottom - h * gh); }
        c.closePath();
      };
      // saucer
      ink(c, t, () => c.ellipse(cx, bottom + 6, gw * 0.95, 12, 0, 0, Math.PI * 2), "#c8443b");
      // the liquid
      const lv = Math.min(1.02, level());
      if (lv > 0) {
        c.save(); c.beginPath(); path(); c.clip();
        c.fillStyle = teaColor(s.tea / Math.max(0.01, lv), t.dark);
        c.fillRect(cx - gw, bottom - lv * gh, gw * 2, lv * gh + 2);
        c.restore();
      }
      ink(c, t, path, null, 2);
      c.setLineDash([4, 4]); c.strokeStyle = t.accent; c.lineWidth = 1.6; c.beginPath();
      c.moveTo(cx - gw * 0.6, bottom - LINE * gh); c.lineTo(cx + gw * 0.6, bottom - LINE * gh); c.stroke(); c.setLineDash([]);
      // teapot (tea) or kettle (water) above, pouring while held
      const pot = s.phase === "water" ? t.surface : "#c8443b";
      const px = cx + gw * 0.9, py = top - 50;
      if (!drawSprite(c, s.phase === "water" ? "kettle" : "teapot", px + 30, py, 96)) {
        ink(c, t, () => c.ellipse(px + 34, py, 34, 26, 0, 0, Math.PI * 2), pot);
        ink(c, t, () => { c.moveTo(px + 4, py + 4); c.lineTo(px - 20, py - 8); c.lineTo(px - 16, py - 14); c.lineTo(px + 6, py - 6); c.closePath(); }, pot);
      }
      if (s.pouring && s.phase !== "done") {
        c.strokeStyle = s.phase === "tea" ? "#8a2410" : (t.dark ? "#7d8a96" : "#a9cbe6");
        c.lineWidth = s.phase === "tea" ? 4 : 5; c.lineCap = "round";
        c.beginPath(); c.moveTo(px - 12, py - 20); c.quadraticCurveTo(px - 30, py + 20, cx, bottom - lv * gh); c.stroke();
      }
      label(c, s.phase === "tea" ? tx("1 · tea", "1 · çay") : s.phase === "water" ? tx("2 · hot water", "2 · sıcak su") : "", 18, 22, t.muted, 12, "left");
    },
  );

  return (
    <div className="kit-stage" ref={wrap}>
      <canvas ref={canvas} />
      <span className="visually-hidden" aria-live="polite">{phase}</span>
    </div>
  );
}

export default function PourTheTea() {
  const [glass, setGlass] = useState(0);
  const [order, setOrder] = useState(() => ORDERS[Math.floor(Math.random() * 3)]);
  const [scores, setScores] = useState<number[]>([]);
  const [last, setLast] = useState<string | null>(null);
  const [end, setEnd] = useState<{ avg: number; nb: boolean } | null>(null);

  if (end) {
    return (
      <Result
        slug="pour-the-tea"
        eyebrow={end.nb ? tx("Six glasses · new best", "Altı bardak · yeni rekor") : tx("Six glasses", "Altı bardak")}
        title={end.avg >= 85 ? tx("Master of the çaydanlık.", "Çaydanlık ustası.") : end.avg >= 65 ? tx("Good tea.", "Güzel çay.") : tx("Mostly drinkable.", "Çoğu içilebilir.")}
        stat={{ value: `${end.avg}`, label: tx("points per glass", "bardak başına puan") }}
        onReplay={() => { setEnd(null); setGlass(0); setScores([]); setLast(null); }}
        share={tx(`Doodad · Pour the Tea: ${end.avg} points a glass.`, `Doodad · Çay Koy: bardak başına ${end.avg} puan.`)}
      >
        <p className="lede">{tx(`Your best is ${readBest(BEST_KEY)}. Half the points are for the fill line, half for the colour.`, `Rekorun ${readBest(BEST_KEY)}. Puanın yarısı çizgi, yarısı renk için.`)}</p>
      </Result>
    );
  }

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Glass", "Bardak")} <b>{glass + 1}</b> / {GLASSES}</span><span>{tx("Order:", "Sipariş:")} <b>{tx(order.en, order.tr)}</b></span></div>
      <Counter
        key={glass}
        glass={glass}
        onServed={(lvl, strength) => {
          const spilled = lvl > 1;
          const fill = spilled ? 0 : Math.max(0, 50 - Math.abs(lvl - LINE) * 400);
          const colour = Math.max(0, 50 - Math.abs(strength - order.strength) * 220);
          const sc = Math.round(fill + colour);
          setLast(spilled ? tx("Spilled! No points for the line.", "Taştı! Çizgi için puan yok.") : tx(`${sc} points: line ${Math.round(fill)}/50, colour ${Math.round(colour)}/50.`, `${sc} puan: çizgi ${Math.round(fill)}/50, renk ${Math.round(colour)}/50.`));
          play(sc >= 80 ? "success" : "blip");
          const all = [...scores, sc];
          setScores(all);
          if (glass + 1 >= GLASSES) {
            const avg = Math.round(all.reduce((a, b) => a + b, 0) / all.length);
            const nb = saveBest(BEST_KEY, avg);
            markPlayed("pour-the-tea");
            play(nb ? "chord" : "reveal");
            setEnd({ avg, nb });
            return;
          }
          setGlass(glass + 1);
          setOrder(ORDERS[Math.floor(Math.random() * 3)]);
        }}
      />
      <p className="kit-note game-note mono" aria-live="polite">{last ?? tx("Hold to pour tea, let go. Then hold again for hot water up to the dashed line. Space works too.", "Çay koymak için basılı tut, bırak. Sonra kesikli çizgiye kadar sıcak su için tekrar basılı tut. Boşluk tuşu da olur.")}</p>
    </div>
  );
}
