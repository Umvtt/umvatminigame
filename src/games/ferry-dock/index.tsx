import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { tx } from "../../lib/i18n";
import { play } from "../../lib/sound";
import { drawSprite, drawSpriteRect, Fx, label, loadSprites, theme, useCanvas, useLoop, usePointer, useRun, type Theme } from "../_kit";

loadSprites(["art:ferry", "pier"]);
export const BEST_KEY = "ferry-dock:best";
const DOCKS = 5;

/** The ferry glides in. Hold to run the engine backwards and slow down; stop with the bow right at the pier, gently. */
function Harbour({ round, onDocked }: { round: number; onDocked: (pts: number) => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const ptr = usePointer(wrap);
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const st = useRef({ x: 0, v: 0, still: 0, done: false, t: 0, ready: false });
  const key = useRef(false);
  const [hud, setHud] = useState({ v: 0, d: 0 });
  const [msg, setMsg] = useState(() => tx("Hold (or Space) to reverse the engine. Stop with the bow at the pier.", "Motoru geri çalıştırmak için basılı tut (ya da boşluk). Pruvayı iskelede durdur."));

  useEffect(() => {
    T.current = theme(wrap.current); fx.el = canvas.current;
    const d = (v: boolean) => (e: KeyboardEvent) => { if (e.key === " ") { e.preventDefault(); key.current = v; } };
    const a = d(true), b = d(false);
    window.addEventListener("keydown", a); window.addEventListener("keyup", b);
    return () => { window.removeEventListener("keydown", a); window.removeEventListener("keyup", b); };
  }, [wrap]);

  const pierX = () => 130;
  const shipW = () => Math.min(260, size.w * 0.3);

  const judge = (gap: number, speed: number) => {
    const s = st.current;
    s.done = true;
    let pts = Math.max(0, Math.round(100 - gap * 2 - speed * 2.5));
    if (speed > 28) { pts = 0; fx.shake(1); play("thud"); setMsg(tx("Crunch! Far too fast.", "Kütt! Çok hızlıydın.")); }
    else if (gap > 60) { pts = Math.max(0, pts); play("thud"); setMsg(tx("Stopped way short of the pier.", "İskeleden çok önce durdun.")); }
    else { play(pts > 80 ? "success" : "blip"); fx.burst(pierX() + gap, size.h * 0.55, T.current?.accent ?? "#888", pts > 80 ? 20 : 8); setMsg(tx(`Docked: ${pts} points.`, `Yanaştı: ${pts} puan.`)); }
    fx.text(pierX() + gap + shipW() / 2, size.h * 0.3, `${pts}`, T.current?.accent ?? "#888", 22);
    window.setTimeout(() => onDocked(pts), 1300);
  };

  useLoop(
    (dt) => {
      fx.update(dt);
      const s = st.current;
      if (!size.w || s.done) return;
      if (!s.ready) { s.x = size.w + 40; s.v = -(95 + round * 18); s.ready = true; }
      s.t += dt;
      const reverse = ptr.current.down || key.current;
      const current = -(4 + round * 3); // the current keeps pushing you towards the pier
      s.v += ((reverse ? 70 : 0) + current) * dt;
      s.x += s.v * dt;
      const gap = s.x - pierX();
      if (gap <= 0) { judge(0, Math.abs(s.v)); return; }
      if (s.v >= 0) { s.v = 0; s.still += dt; if (s.still > 0.6) judge(gap, 0); } else s.still = 0;
      setHud({ v: Math.abs(s.v), d: gap });
    },
    () => {
      const c = ctx(), t = T.current, s = st.current;
      if (!c || !t || !size.w) return;
      c.clearRect(0, 0, size.w, size.h);
      const sea = size.h * 0.62;
      c.fillStyle = t.dark ? "#12283c" : "#cfe3f2"; c.fillRect(0, sea, size.w, size.h - sea);
      c.strokeStyle = t.fg; c.lineWidth = 1.2; c.beginPath();
      for (let x = 0; x <= size.w; x += 24) { const y = sea + Math.sin(x / 30 + s.t * 2) * 3; x ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.stroke();
      drawSpriteRect(c, "pier", -10, sea - 40, pierX() + 10, 90);
      const w = shipW();
      drawSprite(c, "art:ferry", s.x + w / 2, sea - w * 0.2, w);
      // a distance marker
      label(c, `${Math.max(0, Math.round((s.x - pierX()) / 4))} m`, s.x - 10, sea - w * 0.55, t.muted, 12, "right");
      fx.end(c, t);
    },
  );

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Docking", "Yanaşma")} <b>{round + 1}</b> / {DOCKS}</span><span>{tx("Speed", "Hız")} <b>{Math.round(hud.v / 4)}</b> · {Math.round(hud.d / 4)} m</span></div>
      <div className="kit-stage" ref={wrap}><canvas ref={canvas} /></div>
      <p className="kit-note game-note mono" aria-live="polite">{msg}</p>
    </div>
  );
}

export default function FerryDock() {
  const run = useRun<number[]>("ferry-dock", BEST_KEY);
  const [round, setRound] = useState(0);
  const [pts, setPts] = useState<number[]>([]);
  if (run.end) {
    return (
      <Result
        slug="ferry-dock"
        eyebrow={run.end.newBest ? tx("Five dockings · new best", "Beş yanaşma · yeni rekor") : tx("Five dockings", "Beş yanaşma")}
        title={run.end.score >= 400 ? tx("A captain's touch.", "Kaptan eli.") : run.end.score >= 250 ? tx("Steady at the helm.", "Dümende sağlam.") : tx("The pier has some dents.", "İskelede birkaç ezik var.")}
        stat={{ value: String(run.end.score), label: tx("points", "puan") }}
        onReplay={() => { setRound(0); setPts([]); run.replay(); }}
        share={tx(`Doodad · Ferry Dock: ${run.end.score} points.`, `Doodad · Vapur: ${run.end.score} puan.`)}
      >
        <p className="lede">{tx(`Per docking: ${run.end.extra?.join(", ")}. Your best is ${run.end.best}.`, `Yanaşma yanaşma: ${run.end.extra?.join(", ")}. Rekorun ${run.end.best}.`)}</p>
      </Result>
    );
  }
  return (
    <Harbour
      key={`${run.key}-${round}`}
      round={round}
      onDocked={(p) => {
        const all = [...pts, p];
        if (round + 1 < DOCKS) { setPts(all); setRound(round + 1); return; }
        run.finish(all.reduce((a, b) => a + b, 0), all);
      }}
    />
  );
}
