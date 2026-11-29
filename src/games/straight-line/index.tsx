import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { tx } from "../../lib/i18n";
import { markPlayed } from "../../lib/progress";
import { play } from "../../lib/sound";
import { circle, Fx, ink, label, rand, readBest, saveBest, theme, useCanvas, useLoop, usePointer, type Theme } from "../_kit";

export const BEST_KEY = "straight-line:best";
const ROUNDS = 8;
const GRAB = 34;

type Pt = { x: number; y: number };
type Round = { a: Pt; b: Pt };

/** How straight a stroke is: 100 = perfect, falling off as the average wobble grows. */
function accuracy(path: Pt[], a: Pt, b: Pt) {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const nx = -(b.y - a.y) / len, ny = (b.x - a.x) / len;
  const d = path.reduce((s, p) => s + Math.abs((p.x - a.x) * nx + (p.y - a.y) * ny), 0) / Math.max(1, path.length);
  return Math.round(100 * Math.exp(-d / (len * 0.022)));
}

function Board({ onEnd }: { onEnd: (scores: number[]) => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const ptr = usePointer(wrap);
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const accent = () => T.current?.accent ?? "#888";
  const [round, setRound] = useState(0);
  const [msg, setMsg] = useState(() => tx("Press on the first dot and draw to the second.", "İlk noktaya bas ve ikinciye kadar çiz."));
  const rounds = useRef<Round[]>([]);
  const scores = useRef<number[]>([]);
  const path = useRef<Pt[]>([]);
  const drawing = useRef(false);
  const shown = useRef<{ path: Pt[]; score: number; until: number } | null>(null);

  useEffect(() => { T.current = theme(wrap.current); fx.el = canvas.current; }, [wrap]);

  const make = (w: number, h: number): Round => {
    const m = 50;
    for (;;) {
      const a = { x: rand(m, w - m), y: rand(m, h - m) }, b = { x: rand(m, w - m), y: rand(m, h - m) };
      if (Math.hypot(b.x - a.x, b.y - a.y) > Math.min(w, h) * 0.55) return { a, b };
    }
  };

  useLoop(
    (dt) => {
      fx.update(dt);
      if (!size.w) return;
      if (!rounds.current[round]) rounds.current[round] = make(size.w, size.h);
      const r = rounds.current[round];
      const p = ptr.current;
      if (p.pressed) {
        p.pressed = false;
        if (Math.hypot(p.x - r.a.x, p.y - r.a.y) < GRAB && !shown.current) {
          drawing.current = true;
          path.current = [{ x: r.a.x, y: r.a.y }];
          play("tap");
        }
      }
      if (drawing.current && p.down) {
        const last = path.current[path.current.length - 1];
        if (Math.hypot(p.x - last.x, p.y - last.y) > 2) path.current.push({ x: p.x, y: p.y });
      }
      if (p.released) {
        p.released = false;
        if (!drawing.current) return;
        drawing.current = false;
        if (Math.hypot(p.x - r.b.x, p.y - r.b.y) > GRAB) {
          setMsg(tx("Finish on the second dot. Try that one again.", "İkinci noktada bitir. Bunu tekrar dene."));
          path.current = [];
          play("thud");
          return;
        }
        const sc = accuracy(path.current, r.a, r.b);
        scores.current.push(sc);
        fx.burst(r.b.x, r.b.y, accent(), sc > 85 ? 18 : 8); fx.text(r.b.x, r.b.y - 34, `${sc}%`, accent(), 18);
        shown.current = { path: path.current, score: sc, until: performance.now() + 1100 };
        setMsg(sc > 90 ? tx(`${sc}%. Ruler-straight.`, `%${sc}. Cetvel gibi.`) : sc > 75 ? tx(`${sc}%. Nice and steady.`, `%${sc}. Güzel ve sakin.`) : tx(`${sc}%. A bit wobbly.`, `%${sc}. Biraz titrek.`));
        play(sc > 85 ? "success" : "blip");
      }
      if (shown.current && performance.now() > shown.current.until) {
        shown.current = null;
        path.current = [];
        if (round + 1 >= ROUNDS) onEnd(scores.current);
        else setRound(round + 1);
      }
    },
    () => {
      const c = ctx(), t = T.current;
      if (!c || !t || !size.w) return;
      c.clearRect(0, 0, size.w, size.h);
      const r = rounds.current[round];
      if (!r) return;
      // the ideal line, revealed after each stroke
      if (shown.current) {
        c.setLineDash([4, 6]); c.strokeStyle = t.muted; c.lineWidth = 1.2;
        c.beginPath(); c.moveTo(r.a.x, r.a.y); c.lineTo(r.b.x, r.b.y); c.stroke(); c.setLineDash([]);
      }
      const pts = shown.current?.path ?? path.current;
      if (pts.length > 1) {
        c.strokeStyle = t.accent; c.lineWidth = 3.2; c.lineCap = "round"; c.lineJoin = "round";
        c.beginPath(); c.moveTo(pts[0].x, pts[0].y);
        for (const q of pts) c.lineTo(q.x, q.y);
        c.stroke();
      }
      ink(c, t, () => circle(c, r.a.x, r.a.y, 11), t.accent);
      ink(c, t, () => circle(c, r.b.x, r.b.y, 11));
      label(c, "A", r.a.x, r.a.y - 24, t.muted, 11);
      label(c, "B", r.b.x, r.b.y - 24, t.muted, 11);
      if (T.current) fx.end(c, T.current);
    },
  );

  return (
    <div className="kit">
      <div className="kit-hud mono">
        <span>{tx("Line", "Çizgi")} <b>{round + 1}</b> / {ROUNDS}</span>
        <span>{scores.current.length ? tx(`Average ${Math.round(scores.current.reduce((a, b) => a + b, 0) / scores.current.length)}%`, `Ortalama %${Math.round(scores.current.reduce((a, b) => a + b, 0) / scores.current.length)}`) : ""}</span>
      </div>
      <div className="kit-stage" ref={wrap}><canvas ref={canvas} /></div>
      <p className="kit-note game-note mono" aria-live="polite">{msg}</p>
    </div>
  );
}

export default function StraightLine() {
  const [key, setKey] = useState(0);
  const [end, setEnd] = useState<{ avg: number; best: number; newBest: boolean } | null>(null);
  if (end) {
    return (
      <Result
        slug="straight-line"
        eyebrow={end.newBest ? tx("Eight lines · new best", "Sekiz çizgi · yeni rekor") : tx("Eight lines", "Sekiz çizgi")}
        title={end.avg >= 90 ? tx("Steady as a ruler.", "Cetvel gibi sabit.") : end.avg >= 75 ? tx("Pretty straight.", "Oldukça düz.") : tx("Wobbly, but honest.", "Titrek ama dürüst.")}
        stat={{ value: `${end.avg}%`, label: tx("average straightness", "ortalama düzlük") }}
        onReplay={() => { setEnd(null); setKey(key + 1); }}
        share={tx(`Doodad · Straight Line: my lines were ${end.avg}% straight.`, `Doodad · Dümdüz: çizgilerim %${end.avg} düzdü.`)}
      >
        <p className="lede">{tx(`Your best average is ${end.best}%.`, `En iyi ortalaman %${end.best}.`)}</p>
      </Result>
    );
  }
  return (
    <Board
      key={key}
      onEnd={(s) => {
        const avg = Math.round(s.reduce((a, b) => a + b, 0) / s.length);
        const nb = saveBest(BEST_KEY, avg);
        markPlayed("straight-line");
        play(nb ? "chord" : "reveal");
        setEnd({ avg, best: readBest(BEST_KEY) ?? avg, newBest: nb });
      }}
    />
  );
}
