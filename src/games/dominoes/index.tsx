import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { tx } from "../../lib/i18n";
import { markPlayed } from "../../lib/progress";
import { play } from "../../lib/sound";
import { circle, drawSprite, Fx, ink, label, loadSprites, readBest, saveBest, theme, useCanvas, useLoop, usePointer, type Theme } from "../_kit";

loadSprites(["bell"]);

export const BEST_KEY = "dominoes:best";
const SP = 22; // spacing between tiles
const MAX_TURN = 0.75; // a sharper bend than this and the next tile is missed

type Level = { tiles: number; start: [number, number]; bell: [number, number]; walls: [number, number, number, number][] };
const LEVELS: Level[] = [
  { tiles: 40, start: [0.1, 0.8], bell: [0.88, 0.2], walls: [] },
  { tiles: 40, start: [0.1, 0.5], bell: [0.9, 0.5], walls: [[0.45, 0.2, 0.08, 0.6]] },
  { tiles: 42, start: [0.1, 0.2], bell: [0.9, 0.8], walls: [[0.3, 0, 0.07, 0.62], [0.62, 0.38, 0.07, 0.62]] },
  { tiles: 38, start: [0.12, 0.85], bell: [0.5, 0.18], walls: [[0.28, 0.3, 0.44, 0.07], [0.62, 0.55, 0.07, 0.45]] },
];

type Tile = { x: number; y: number; a: number; fell: number; ok: boolean };

function Table({ level, onDone }: { level: number; onDone: (left: number, rang: boolean) => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const ptr = usePointer(wrap);
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const L = LEVELS[level];
  const tiles = useRef<Tile[]>([]);
  const drawing = useRef(false);
  const toppling = useRef(-1);
  const clock = useRef(0);
  const [count, setCount] = useState(0);
  const [phase, setPhase] = useState<"draw" | "fall" | "done">("draw");
  const [msg, setMsg] = useState(() => tx("Draw a path from the first domino to the bell.", "İlk dominodan zile bir yol çiz."));
  const rang = useRef(false);

  useEffect(() => { T.current = theme(wrap.current); fx.el = canvas.current; }, [wrap]);

  const px = (f: [number, number]) => ({ x: f[0] * size.w, y: f[1] * size.h });
  const inWall = (x: number, y: number) => L.walls.some(([wx, wy, ww, wh]) => x > wx * size.w - 6 && x < (wx + ww) * size.w + 6 && y > wy * size.h - 6 && y < (wy + wh) * size.h + 6);

  useLoop(
    (dt) => {
      fx.update(dt);
      if (!size.w) return;
      const p = ptr.current, start = px(L.start);
      if (phase === "draw") {
        if (p.pressed) {
          p.pressed = false;
          if (Math.hypot(p.x - start.x, p.y - start.y) < 30) { drawing.current = true; tiles.current = [{ x: start.x, y: start.y, a: 0, fell: 0, ok: true }]; setCount(1); }
        }
        if (drawing.current && p.down) {
          const last = tiles.current[tiles.current.length - 1];
          const d = Math.hypot(p.x - last.x, p.y - last.y);
          if (d >= SP && tiles.current.length < L.tiles) {
            const a = Math.atan2(p.y - last.y, p.x - last.x);
            const x = last.x + Math.cos(a) * SP, y = last.y + Math.sin(a) * SP;
            if (inWall(x, y)) { drawing.current = false; setMsg(tx("That's a wall. Draw around it.", "Orası duvar. Etrafından çiz.")); }
            else {
              if (tiles.current.length === 1) tiles.current[0].a = a;
              let turn = a - last.a; turn = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)));
              tiles.current.push({ x, y, a, fell: 0, ok: turn < MAX_TURN });
              setCount(tiles.current.length);
            }
          }
        }
        if (p.released) { p.released = false; drawing.current = false; }
        return;
      }
      if (phase === "fall") {
        clock.current += dt;
        const k = toppling.current;
        const cur = tiles.current[k];
        cur.fell = Math.min(1, cur.fell + dt * 9);
        if (cur.fell >= 1) {
          play("tick");
          const next = tiles.current[k + 1];
          const bell = px(L.bell);
          if (Math.hypot(cur.x - bell.x, cur.y - bell.y) < 34) { rang.current = true; play("ding"); fx.burst(bell.x, bell.y, "#e2b648", 24, 200); fx.shake(0.4); setPhase("done"); window.setTimeout(() => onDone(L.tiles - tiles.current.length, true), 1300); return; }
          if (next && next.ok) toppling.current = k + 1;
          else {
            setPhase("done"); play("thud");
            setMsg(next ? tx("Too sharp a bend: the chain broke.", "Dönüş çok keskin: zincir koptu.") : tx("The chain ended before the bell.", "Zincir zilden önce bitti."));
            window.setTimeout(() => onDone(0, false), 1500);
          }
        }
      }
    },
    () => {
      const c = ctx(), t = T.current;
      if (!c || !t || !size.w) return;
      c.clearRect(0, 0, size.w, size.h);
      for (const [wx, wy, ww, wh] of L.walls) ink(c, t, () => c.rect(wx * size.w, wy * size.h, ww * size.w, wh * size.h), t.dark ? "#2a2d33" : "#d8d2c4");
      const bell = px(L.bell);
      if (!drawSprite(c, "bell", bell.x, bell.y - 2, rang.current ? 52 : 46)) ink(c, t, () => { c.moveTo(bell.x - 16, bell.y + 10); c.quadraticCurveTo(bell.x - 16, bell.y - 16, bell.x, bell.y - 18); c.quadraticCurveTo(bell.x + 16, bell.y - 16, bell.x + 16, bell.y + 10); c.closePath(); }, rang.current ? t.accent : "#e2c065");

      if (!tiles.current.length) { const s = px(L.start); ink(c, t, () => circle(c, s.x, s.y, 12), t.soft); label(c, tx("start", "başla"), s.x, s.y + 24, t.muted, 11); }
      tiles.current.forEach((d, i) => {
        c.save(); c.translate(d.x, d.y); c.rotate(d.a);
        const lean = d.fell * 1.2;
        const w = 6 + Math.sin(lean) * 14, h = 18;
        ink(c, t, () => c.roundRect(-w / 2 + Math.sin(lean) * 6, -h / 2, w, h, 2), d.ok ? (i === 0 ? t.accent : t.fg) : "#e0603a", 1.2);
        c.restore();
      });
      if (T.current) fx.end(c, T.current);
    },
  );

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Table", "Masa")} <b>{level + 1}</b> / {LEVELS.length}</span><span>{tx(`Tiles ${count}/${L.tiles}`, `Taş ${count}/${L.tiles}`)}</span></div>
      <div className="kit-stage" ref={wrap}><canvas ref={canvas} /></div>
      <div className="kit-row">
        <button type="button" className="button button-ghost" disabled={phase !== "draw" || !count} onClick={() => { tiles.current = []; setCount(0); }}>{tx("Clear", "Temizle")}</button>
        <button type="button" className="button" disabled={phase !== "draw" || count < 2} onClick={() => { toppling.current = 0; setPhase("fall"); play("tap"); }}>{tx("Tip the first one", "İlkini it")} <span className="arrow" aria-hidden>→</span></button>
      </div>
      <p className="kit-note game-note mono" aria-live="polite">{msg} {phase === "draw" ? tx("Smooth curves only: tiles on a sharp bend turn red and won't be hit.", "Sadece yumuşak kıvrımlar: keskin dönüşteki taşlar kırmızı olur ve devrilmez.") : ""}</p>
    </div>
  );
}

export default function Dominoes() {
  const [level, setLevel] = useState(0);
  const [score, setScore] = useState(0);
  const [tries, setTries] = useState(0);
  const [end, setEnd] = useState<{ s: number; tries: number; nb: boolean } | null>(null);
  const [round, setRound] = useState(0);
  if (end) {
    return (
      <Result
        slug="dominoes"
        eyebrow={end.nb ? tx("All four bells · new best", "Dört zil · yeni rekor") : tx("All four bells", "Dört zil")}
        title={end.tries <= 4 ? tx("First try, every time.", "Her seferinde ilk denemede.") : tx("Ding, ding, ding, ding.", "Dın, dın, dın, dın.")}
        stat={{ value: String(end.s), label: tx(`tiles spared · ${end.tries} tries`, `artan taş · ${end.tries} deneme`) }}
        onReplay={() => { setEnd(null); setLevel(0); setScore(0); setTries(0); setRound(round + 1); }}
        share={tx(`Doodad · Dominoes: four bells rung with ${end.s} tiles to spare.`, `Doodad · Domino: dört zil, ${end.s} taş artırarak.`)}
      >
        <p className="lede">{tx(`Your best is ${readBest(BEST_KEY)} tiles spared. Shorter paths save tiles.`, `Rekorun ${readBest(BEST_KEY)} artan taş. Kısa yollar taş kazandırır.`)}</p>
      </Result>
    );
  }
  return (
    <Table
      key={`${level}-${tries}-${round}`}
      level={level}
      onDone={(left, rang) => {
        const t = tries + 1;
        setTries(t);
        if (!rang) return;
        const s = score + left;
        setScore(s);
        if (level + 1 < LEVELS.length) { setLevel(level + 1); return; }
        const nb = saveBest(BEST_KEY, s);
        markPlayed("dominoes");
        play(nb ? "chord" : "reveal");
        setEnd({ s, tries: t, nb });
      }}
    />
  );
}
