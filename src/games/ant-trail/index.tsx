import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { tx } from "../../lib/i18n";
import { markPlayed } from "../../lib/progress";
import { play } from "../../lib/sound";
import { circle, drawSprite, drawSpriteRect, Fx, ink, label, loadSprites, readBest, saveBest, theme, useCanvas, useLoop, usePointer, type Theme } from "../_kit";

loadSprites(["ant", "crumb", "anthill", "puddle", "anthouse", "spider"]);

export const BEST_KEY = "ant-trail:best";
const ANTS = 12;
const SPEED = 70;

type Level = { crumbs: number; puddles: [number, number, number][]; spiders: [number, number, number][] };
// positions are fractions of the board; spiders: x, y-range centre, speed
const LEVELS: Level[] = [
  { crumbs: 3, puddles: [[0.5, 0.5, 0.17]], spiders: [] },
  { crumbs: 4, puddles: [[0.36, 0.32, 0.15], [0.64, 0.68, 0.15]], spiders: [] },
  { crumbs: 4, puddles: [[0.5, 0.16, 0.13], [0.5, 0.84, 0.13], [0.3, 0.5, 0.09], [0.72, 0.5, 0.09]], spiders: [] },
  { crumbs: 5, puddles: [[0.5, 0.5, 0.14]], spiders: [[0.3, 0.5, 0.6]] },
  { crumbs: 5, puddles: [[0.4, 0.2, 0.12], [0.62, 0.78, 0.12]], spiders: [[0.28, 0.5, 0.7], [0.74, 0.5, 0.9]] },
];

type Ant = { x: number; y: number; a: number; target: number; alive: boolean; home: boolean; t: number };

function Field({ level, onDone }: { level: number; onDone: (saved: number) => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const ptr = usePointer(wrap);
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const accent = () => T.current?.accent ?? "#888";
  const L = LEVELS[level];
  const crumbs = useRef<{ x: number; y: number }[]>([]);
  const ants = useRef<Ant[]>([]);
  const spawned = useRef(0);
  const clock = useRef(0);
  const [running, setRunning] = useState(false);
  const [left, setLeft] = useState(L.crumbs);
  const [saved, setSaved] = useState(0);
  const finished = useRef(false);

  useEffect(() => { T.current = theme(wrap.current); fx.el = canvas.current; }, [wrap]);

  const geo = () => {
    const m = Math.min(size.w, size.h);
    return {
      nest: { x: 46, y: size.h / 2 },
      home: { x: size.w - 46, y: size.h / 2 },
      puddles: L.puddles.map(([x, y, r]) => ({ x: x * size.w, y: y * size.h, r: r * m })),
      spiders: L.spiders.map(([x, y, sp]) => ({ x: x * size.w, y: size.h * (y + 0.32 * Math.sin(clock.current * sp * 1.6)), r: 16 })),
    };
  };

  useLoop(
    (dt) => {
      fx.update(dt);
      if (!size.w) return;
      const p = ptr.current;
      if (p.pressed) {
        p.pressed = false;
        if (!running) {
          const hit = crumbs.current.findIndex((c) => Math.hypot(c.x - p.x, c.y - p.y) < 16);
          if (hit >= 0) { crumbs.current.splice(hit, 1); setLeft(L.crumbs - crumbs.current.length); play("tick"); }
          else if (crumbs.current.length < L.crumbs) { crumbs.current.push({ x: p.x, y: p.y }); setLeft(L.crumbs - crumbs.current.length); play("tap"); }
        }
      }
      if (!running) return;
      clock.current += dt;
      const g = geo();
      if (spawned.current < ANTS && clock.current > spawned.current * 0.4) {
        ants.current.push({ x: g.nest.x, y: g.nest.y, a: 0, target: 0, alive: true, home: false, t: Math.random() * 10 });
        spawned.current++;
      }
      const path = [...crumbs.current, g.home];
      let active = 0;
      for (const a of ants.current) {
        if (!a.alive || a.home) continue;
        active++;
        a.t += dt;
        const tg = path[Math.min(a.target, path.length - 1)];
        const want = Math.atan2(tg.y - a.y, tg.x - a.x) + Math.sin(a.t * 3.1) * 0.35;
        let d = want - a.a; d = Math.atan2(Math.sin(d), Math.cos(d));
        a.a += Math.max(-4 * dt, Math.min(4 * dt, d));
        a.x += Math.cos(a.a) * SPEED * dt;
        a.y += Math.sin(a.a) * SPEED * dt;
        if (Math.hypot(tg.x - a.x, tg.y - a.y) < 14) {
          if (a.target >= path.length - 1) { a.home = true; setSaved((s) => s + 1); play("blip"); fx.burst(tg.x, tg.y, accent(), 6, 90); fx.text(tg.x, tg.y - 26, "+1", accent(), 13); }
          else a.target++;
        }
        if (g.puddles.some((q) => Math.hypot(q.x - a.x, q.y - a.y) < q.r) || g.spiders.some((s) => Math.hypot(s.x - a.x, s.y - a.y) < s.r + 4) || a.x < -10 || a.y < -10 || a.x > size.w + 10 || a.y > size.h + 10) {
          a.alive = false;
          fx.burst(a.x, a.y, "#7fb2e0", 8, 80);
        }
      }
      if (!finished.current && spawned.current >= ANTS && active === 0) {
        finished.current = true;
        const s = ants.current.filter((a) => a.home).length;
        play(s >= 9 ? "success" : "thud");
        window.setTimeout(() => onDone(s), 900);
      }
    },
    () => {
      const c = ctx(), t = T.current;
      if (!c || !t || !size.w) return;
      c.clearRect(0, 0, size.w, size.h);
      const g = geo();
      for (const q of g.puddles) { if (!drawSpriteRect(c, "puddle", q.x - q.r * 1.12, q.y - q.r * 1.12, q.r * 2.24, q.r * 2.24)) ink(c, t, () => circle(c, q.x, q.y, q.r), t.dark ? "#1d3550" : "#cfe3f2"); }
      // trail preview
      const path = [g.nest, ...crumbs.current, g.home];
      c.setLineDash([3, 6]); c.strokeStyle = t.muted; c.lineWidth = 1.2; c.beginPath();
      path.forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y))); c.stroke(); c.setLineDash([]);
      if (!drawSprite(c, "anthill", g.nest.x, g.nest.y - 6, 84)) ink(c, t, () => { c.ellipse(g.nest.x, g.nest.y + 8, 30, 18, 0, Math.PI, 0); c.closePath(); }, "#b98c55");
      if (!drawSprite(c, "anthouse", g.home.x, g.home.y - 4, 66)) ink(c, t, () => { c.moveTo(g.home.x - 26, g.home.y + 18); c.lineTo(g.home.x, g.home.y - 18); c.lineTo(g.home.x + 26, g.home.y + 18); c.closePath(); }, t.soft);
      label(c, tx("home", "yuva"), g.home.x, g.home.y + 32, t.muted, 11);
      crumbs.current.forEach((q, i) => { drawSprite(c, "crumb", q.x, q.y, 22); label(c, String(i + 1), q.x, q.y - 14, t.muted, 10); });
      for (const s of g.spiders) {
        if (drawSprite(c, "spider", s.x, s.y, 46)) continue;
        c.strokeStyle = t.fg; c.lineWidth = 1.4; c.beginPath();
        for (let k = 0; k < 4; k++) { const dy = -6 + k * 4; c.moveTo(s.x - 4, s.y + dy); c.lineTo(s.x - 16, s.y + dy * 2); c.moveTo(s.x + 4, s.y + dy); c.lineTo(s.x + 16, s.y + dy * 2); }
        c.stroke();
        ink(c, t, () => circle(c, s.x, s.y, 9), t.fg);
      }
      for (const a of ants.current) {
        if (!a.alive || a.home) continue;
        if (drawSprite(c, "ant", a.x, a.y, 24, a.a)) continue;
        c.save(); c.translate(a.x, a.y); c.rotate(a.a);
        c.fillStyle = t.fg; c.beginPath(); c.ellipse(-5, 0, 4, 3, 0, 0, Math.PI * 2); c.ellipse(1, 0, 2.4, 2, 0, 0, Math.PI * 2); c.ellipse(6, 0, 2.6, 2.4, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = t.fg; c.lineWidth = 1; c.beginPath(); for (const x of [-3, 1, 4]) { c.moveTo(x, 0); c.lineTo(x - 2, -6); c.moveTo(x, 0); c.lineTo(x - 2, 6); } c.stroke();
        c.restore();
      }
      if (T.current) fx.end(c, T.current);
    },
  );

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Level", "Seviye")} <b>{level + 1}</b> / {LEVELS.length}</span><span>{running ? tx(`Home ${saved}/${ANTS}`, `Yuvada ${saved}/${ANTS}`) : tx(`Crumbs left ${left}`, `Kalan kırıntı ${left}`)}</span></div>
      <div className="kit-stage" ref={wrap}><canvas ref={canvas} /></div>
      <div className="kit-row">
        <button type="button" className="button button-ghost" disabled={running || !crumbs.current.length} onClick={() => { crumbs.current = []; setLeft(L.crumbs); }}>{tx("Clear crumbs", "Kırıntıları temizle")}</button>
        <button type="button" className="button" disabled={running} onClick={() => { setRunning(true); play("tap"); }}>{tx("Release the ants", "Karıncaları sal")} <span className="arrow" aria-hidden>→</span></button>
      </div>
      <p className="kit-note game-note mono">{tx("Click to drop crumbs; ants follow them in order, then head home. Avoid puddles and spiders. Click a crumb to pick it up.", "Kırıntı bırakmak için tıkla; karıncalar onları sırayla izler, sonra yuvaya gider. Su birikintilerinden ve örümceklerden kaçın. Kırıntıyı geri almak için ona tıkla.")}</p>
    </div>
  );
}

export default function AntTrail() {
  const [level, setLevel] = useState(0);
  const [results, setResults] = useState<number[]>([]);
  const [end, setEnd] = useState<{ total: number; nb: boolean } | null>(null);
  if (end) {
    return (
      <Result
        slug="ant-trail"
        eyebrow={end.nb ? tx("Five levels · new best", "Beş seviye · yeni rekor") : tx("Five levels", "Beş seviye")}
        title={end.total >= 52 ? tx("The colony thanks you.", "Koloni sana teşekkür ediyor.") : end.total >= 36 ? tx("Most of them made it.", "Çoğu yuvaya vardı.") : tx("A rough day for ants.", "Karıncalar için zor bir gün.")}
        stat={{ value: `${end.total}/${ANTS * LEVELS.length}`, label: tx("ants home", "karınca yuvada") }}
        onReplay={() => { setEnd(null); setLevel(0); setResults([]); }}
        share={tx(`Doodad · Ant Trail: I led ${end.total} of ${ANTS * LEVELS.length} ants home.`, `Doodad · Karınca Yolu: ${ANTS * LEVELS.length} karıncanın ${end.total} tanesini yuvaya götürdüm.`)}
      >
        <p className="lede">{tx(`Per level: ${results.join(", ")}. Your best total is ${readBest(BEST_KEY)}.`, `Seviye seviye: ${results.join(", ")}. En iyi toplamın ${readBest(BEST_KEY)}.`)}</p>
      </Result>
    );
  }
  return (
    <Field
      key={level}
      level={level}
      onDone={(s) => {
        const all = [...results, s];
        setResults(all);
        if (level + 1 < LEVELS.length) { setLevel(level + 1); return; }
        const total = all.reduce((a, b) => a + b, 0);
        const nb = saveBest(BEST_KEY, total);
        markPlayed("ant-trail");
        play(nb ? "chord" : "reveal");
        setEnd({ total, nb });
      }}
    />
  );
}
