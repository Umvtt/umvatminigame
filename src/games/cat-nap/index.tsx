import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { formatSeconds } from "../../lib/format";
import { tx } from "../../lib/i18n";
import { play } from "../../lib/sound";
import { drawSprite, Fx, label, loadSprites, rand, theme, useCanvas, useLoop, useOnStart, usePointer, useRun, type Theme } from "../_kit";

loadSprites(["tiptoe", "art:cat", "eyes"]);
export const BEST_KEY = "cat-nap:best";
const ROOMS = 3, CAUGHT = 4;

type Mood = "sleep" | "stir" | "awake";

/** Hold to tiptoe towards the door. When the cat stirs, stop; if it opens its eyes and sees you moving, start the room again. */
function Room({ room, onDone }: { room: number; onDone: (caught: number) => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const ptr = usePointer(wrap);
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const st = useRef({ x: 60, mood: "sleep" as Mood, timer: 3, caught: 0, moving: false, done: false, step: 0 });
  const key = useRef(false);
  const [hud, setHud] = useState({ mood: "sleep" as Mood, caught: 0, x: 0 });

  useEffect(() => {
    T.current = theme(wrap.current); fx.el = canvas.current;
    const d = (v: boolean) => (e: KeyboardEvent) => { if (e.key === " " || e.key === "ArrowRight") { e.preventDefault(); key.current = v; } };
    const a = d(true), b = d(false);
    window.addEventListener("keydown", a); window.addEventListener("keyup", b);
    return () => { window.removeEventListener("keydown", a); window.removeEventListener("keyup", b); };
  }, [wrap]);

  useLoop(
    (dt) => {
      fx.update(dt);
      const s = st.current;
      if (!size.w || s.done) return;
      s.moving = ptr.current.down || key.current;
      if (s.moving) { s.x += (70 + room * 10) * dt; s.step += dt * 8; }
      s.timer -= dt;
      if (s.timer <= 0) {
        if (s.mood === "sleep") { s.mood = "stir"; s.timer = Math.max(0.45, 0.9 - room * 0.15); play("tick"); }
        else if (s.mood === "stir") { s.mood = "awake"; s.timer = rand(1.1, 2.2); play("blip"); }
        else { s.mood = "sleep"; s.timer = rand(1.4, 3.6) - room * 0.3; }
      }
      if (s.mood === "awake" && s.moving) {
        s.caught++; play("thud"); fx.shake(0.8); fx.text(size.w * 0.5, size.h * 0.3, tx("Caught!", "Yakalandın!"), "#e0603a", 22);
        s.x = 60; s.mood = "sleep"; s.timer = 2;
      }
      if (s.x >= size.w - 90) { s.done = true; play("success"); fx.burst(size.w - 70, size.h * 0.55, T.current?.accent ?? "#888", 20); window.setTimeout(() => onDone(s.caught), 700); }
      setHud({ mood: s.mood, caught: s.caught, x: s.x });
    },
    () => {
      const c = ctx(), t = T.current, s = st.current;
      if (!c || !t || !size.w) return;
      c.clearRect(0, 0, size.w, size.h);
      const floor = size.h - 40;
      c.fillStyle = t.dark ? "#1d1a17" : "#efe6d6"; c.fillRect(0, floor, size.w, 40);
      c.strokeStyle = t.fg; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, floor); c.lineTo(size.w, floor); c.stroke();
      // the door
      c.fillStyle = t.dark ? "#3a2c20" : "#d2a06a"; c.fillRect(size.w - 70, floor - 150, 54, 150); c.strokeRect(size.w - 70, floor - 150, 54, 150);
      c.fillStyle = t.fg; c.beginPath(); c.arc(size.w - 26, floor - 72, 3, 0, Math.PI * 2); c.fill();
      // the cat on a rug in the middle
      const cx = size.w * 0.5, cy = floor - 40;
      c.fillStyle = t.soft; c.beginPath(); c.ellipse(cx, floor - 6, 110, 12, 0, 0, Math.PI * 2); c.fill();
      drawSprite(c, "art:cat", cx, cy - 6 - (s.mood === "awake" ? 8 : 0), 150);
      if (s.mood === "awake") drawSprite(c, "eyes", cx - 32, cy - 26, 46);
      label(c, s.mood === "sleep" ? "z z z" : s.mood === "stir" ? "?" : "!", cx + 40, cy - 70, s.mood === "awake" ? "#e0603a" : s.mood === "stir" ? "#d9a21a" : t.muted, s.mood === "sleep" ? 16 : 30, "center", 700);
      drawSprite(c, "tiptoe", s.x, floor - 45 + (s.moving ? Math.abs(Math.sin(s.step)) * -3 : 0), 90);
      fx.end(c, t);
    },
  );

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Room", "Oda")} <b>{room + 1}</b> / {ROOMS}</span><span>{tx(`Caught ${hud.caught}`, `Yakalanma ${hud.caught}`)}</span></div>
      <div className="kit-stage" ref={wrap}><canvas ref={canvas} /></div>
      <p className={`kit-note game-note mono cat-mood is-${hud.mood}`} aria-live="polite">
        {hud.mood === "sleep" ? tx("Zzz… Hold (or Space / →) to tiptoe towards the door.", "Zzz… Kapıya doğru sessizce yürümek için basılı tut (ya da boşluk / →).") : hud.mood === "stir" ? tx("It's stirring: let go, freeze!", "Kıpırdanıyor: bırak, donup kal!") : tx("Eyes open! Don't move.", "Gözler açık! Kıpırdama.")}
      </p>
    </div>
  );
}

export default function CatNap() {
  const run = useRun<number>("cat-nap", BEST_KEY, false);
  const [room, setRoom] = useState(0);
  const [caught, setCaught] = useState(0);
  const [start, setStart] = useState(() => performance.now());
  useOnStart(() => setStart(performance.now()));
  if (run.end) {
    return (
      <Result
        slug="cat-nap"
        eyebrow={run.end.newBest ? tx("Three rooms · new best", "Üç oda · yeni rekor") : tx("Three rooms", "Üç oda")}
        title={run.end.extra === 0 ? tx("Silent as a shadow.", "Gölge kadar sessiz.") : tx("Out the door.", "Kapıdan çıktın.")}
        stat={{ value: formatSeconds(run.end.score), label: tx(`caught ${run.end.extra}×`, `${run.end.extra} kez yakalandın`) }}
        onReplay={() => { setRoom(0); setCaught(0); setStart(performance.now()); run.replay(); }}
        share={tx(`Doodad · Cat Nap: three rooms in ${formatSeconds(run.end.score)}.`, `Doodad · Kedi Uykusu: üç oda ${formatSeconds(run.end.score)} içinde.`)}
      >
        <p className="lede">{tx(`Your best is ${formatSeconds(run.end.best)}. Each time you're caught costs ${CAUGHT} seconds on top of walking back.`, `Rekorun ${formatSeconds(run.end.best)}. Her yakalanma geri yürümenin üstüne ${CAUGHT} saniye ekler.`)}</p>
      </Result>
    );
  }
  return <Room key={`${run.key}-${room}`} room={room} onDone={(n) => { const all = caught + n; if (room + 1 < ROOMS) { setCaught(all); setRoom(room + 1); } else run.finish(+((performance.now() - start) / 1000 + all * CAUGHT).toFixed(1), all); }} />;
}
