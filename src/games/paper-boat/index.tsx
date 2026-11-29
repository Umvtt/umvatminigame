import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { tx } from "../../lib/i18n";
import { play } from "../../lib/sound";
import { drawSprite, Fx, loadSprites, rand, theme, useCanvas, useLoop, usePointer, useRun, type Theme } from "../_kit";

loadSprites(["art:boat", "rock", "whirl", "leafy"]);
export const BEST_KEY = "paper-boat:best";

type Thing = { kind: "rock" | "whirl" | "leaf"; x: number; y: number; r: number; got?: boolean };

/** The stream carries the boat. Tap on one side of it to blow it towards the other. Dodge rocks and whirlpools; leaves are a bonus. */
function Stream({ onEnd }: { onEnd: (m: number, leaves: number) => void }) {
  const { wrap, canvas, size, ctx } = useCanvas();
  const ptr = usePointer(wrap);
  const T = useRef<Theme | null>(null);
  const [fx] = useState(() => new Fx());
  const boat = useRef({ x: 0, vx: 0, a: 0 });
  const things = useRef<Thing[]>([]);
  const dist = useRef(0), leaves = useRef(0), over = useRef(false), spawnAt = useRef(220), clock = useRef(0);
  const keys = useRef({ l: false, r: false });
  const [hud, setHud] = useState({ m: 0, leaves: 0 });

  useEffect(() => {
    T.current = theme(wrap.current); fx.el = canvas.current;
    const k = (v: boolean) => (e: KeyboardEvent) => { if (e.key === "ArrowLeft") { keys.current.l = v; e.preventDefault(); } if (e.key === "ArrowRight") { keys.current.r = v; e.preventDefault(); } };
    const a = k(true), b = k(false);
    window.addEventListener("keydown", a); window.addEventListener("keyup", b);
    return () => { window.removeEventListener("keydown", a); window.removeEventListener("keyup", b); };
  }, [wrap]);
  const banks = (y: number) => { const w = size.w * 0.62, mid = size.w / 2 + Math.sin((dist.current + (size.h - y)) / 260) * size.w * 0.14; return [mid - w / 2, mid + w / 2]; };

  useLoop(
    (dt) => {
      fx.update(dt);
      const b = boat.current;
      if (!size.w || over.current) return;
      if (!b.x) b.x = size.w / 2;
      clock.current += dt;
      const speed = 70 + Math.min(130, clock.current * 2.2);
      dist.current += speed * dt;
      const by = size.h * 0.75, p = ptr.current;
      // a puff of breath from the side you tap pushes the boat away from it
      if (p.pressed) { p.pressed = false; const dir = p.x < b.x ? 1 : -1; b.vx += dir * 150; play("whoosh"); fx.burst(b.x - dir * 26, by, "#cfe3f2", 6, 80, 0); }
      if (keys.current.l) b.vx -= 360 * dt;
      if (keys.current.r) b.vx += 360 * dt;
      b.vx *= Math.pow(0.35, dt);
      b.x += b.vx * dt; b.a = b.vx / 600;
      for (const th of things.current) th.y += speed * dt;
      if (dist.current > spawnAt.current) {
        const [l, r] = banks(-40);
        const roll = Math.random();
        things.current.push({ kind: roll < 0.5 ? "rock" : roll < 0.72 ? "whirl" : "leaf", x: rand(l + 30, r - 30), y: -40, r: roll < 0.5 ? rand(18, 28) : roll < 0.72 ? 42 : 14 });
        spawnAt.current = dist.current + rand(150, 260) - Math.min(90, clock.current * 1.2);
      }
      things.current = things.current.filter((th) => th.y < size.h + 60);
      for (const th of things.current) {
        const d = Math.hypot(th.x - b.x, th.y - by);
        if (th.kind === "whirl" && d < th.r * 1.8) { const pull = (1 - d / (th.r * 1.8)) * 260; b.vx += Math.sign(th.x - b.x) * pull * dt; b.a += dt * 3; if (d < th.r * 0.45) end(tx("Swallowed by a whirlpool.", "Girdap yuttu.")); }
        if (th.kind === "rock" && d < th.r + 14) end(tx("Hit a rock.", "Kayaya çarptı."));
        if (th.kind === "leaf" && !th.got && d < 28) { th.got = true; leaves.current++; play("blip"); fx.burst(th.x, th.y, "#5cae47", 10, 100, 0); fx.text(th.x, th.y - 24, "+10", T.current?.accent ?? "#888", 14); }
      }
      const [l, r] = banks(by);
      if (b.x < l + 14 || b.x > r - 14) end(tx("Ran aground.", "Karaya oturdu."));
      setHud({ m: Math.round(dist.current / 10), leaves: leaves.current });
      function end(why: string) {
        if (over.current) return;
        over.current = true; play("thud"); fx.shake(1); fx.text(b.x, by - 50, why, "#e0603a", 16);
        window.setTimeout(() => onEnd(Math.round(dist.current / 10), leaves.current), 1100);
      }
    },
    () => {
      const c = ctx(), t = T.current;
      if (!c || !t || !size.w) return;
      c.fillStyle = t.dark ? "#1d2a1a" : "#b9d6a2"; c.fillRect(0, 0, size.w, size.h);
      c.fillStyle = t.dark ? "#12283c" : "#bfe0f2"; c.beginPath();
      for (let y = 0; y <= size.h; y += 10) { const [l] = banks(y); y ? c.lineTo(l, y) : c.moveTo(l, y); }
      for (let y = size.h; y >= 0; y -= 10) { const [, r] = banks(y); c.lineTo(r, y); }
      c.closePath(); c.fill(); c.strokeStyle = t.fg; c.lineWidth = 1.6; c.stroke();
      // flow lines
      c.strokeStyle = t.dark ? "#2b4a66" : "#8fc2e2"; c.lineWidth = 1.2;
      for (let i = 0; i < 14; i++) { const y = ((i * 70 + dist.current) % (size.h + 70)) - 35; const [l, r] = banks(y); const x = l + ((i * 137) % 100) / 100 * (r - l); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 18); c.stroke(); }
      for (const th of things.current) {
        if (th.kind === "rock") drawSprite(c, "rock", th.x, th.y, th.r * 2.4);
        else if (th.kind === "whirl") drawSprite(c, "whirl", th.x, th.y, th.r * 2.4, clock.current * 3);
        else if (!th.got) drawSprite(c, "leafy", th.x, th.y, 40, clock.current);
      }
      const b = boat.current;
      drawSprite(c, "art:boat", b.x, size.h * 0.75, 64, b.a);
      fx.end(c, t);
    },
  );

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Distance", "Mesafe")} <b>{hud.m} m</b></span><span>{tx(`Leaves ${hud.leaves}`, `Yaprak ${hud.leaves}`)}</span></div>
      <div className="kit-stage" ref={wrap}><canvas ref={canvas} /></div>
      <p className="kit-note game-note mono">{tx("Tap beside the boat to blow it the other way (or use the arrow keys). Dodge rocks and the banks; whirlpools pull you in. Leaves are worth 10 m each.", "Gemiyi öbür yana üflemek için yanına dokun (ya da ok tuşları). Kayalardan ve kıyıdan kaçın; girdaplar içine çeker. Her yaprak 10 m değerinde.")}</p>
    </div>
  );
}

export default function PaperBoat() {
  const run = useRun<number>("paper-boat", BEST_KEY);
  if (run.end) {
    return (
      <Result
        slug="paper-boat"
        eyebrow={run.end.newBest ? tx("Sunk · new best", "Battı · yeni rekor") : tx("Sunk", "Battı")}
        title={run.end.score >= 500 ? tx("All the way to the sea.", "Ta denize kadar.") : run.end.score >= 250 ? tx("A long voyage.", "Uzun bir yolculuk.") : tx("A short trip.", "Kısa bir gezinti.")}
        stat={{ value: `${run.end.score} m`, label: tx(`incl. ${run.end.extra} leaves`, `${run.end.extra} yaprak dahil`) }}
        onReplay={run.replay}
        share={tx(`Doodad · Paper Boat: ${run.end.score} m downstream.`, `Doodad · Kâğıt Gemi: dere boyunca ${run.end.score} m.`)}
      >
        <p className="lede">{tx(`Your best is ${run.end.best} m. The stream speeds up the further you go.`, `Rekorun ${run.end.best} m. İlerledikçe dere hızlanır.`)}</p>
      </Result>
    );
  }
  return <Stream key={run.key} onEnd={(m, l) => run.finish(m + l * 10, l)} />;
}
