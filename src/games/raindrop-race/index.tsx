import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import { prefersReducedMotion } from "../../hooks/useReducedMotion";
import { markPlayed } from "../../lib/progress";
import { play } from "../../lib/sound";
import { drawSprite, loadSprites } from "../../lib/sprites";

loadSprites(["drop"]);
import { tx } from "../../lib/i18n";
import { sketchify } from "../_kit/sketch";

export const STATS_KEY = "raindrop-race:stats";
const NAMES = ["A", "B", "C", "D", "E"];
const LAYOUTS = { wide: { W: 900, H: 600 }, tall: { W: 520, H: 720 } } as const;
type LayoutName = keyof typeof LAYOUTS;

type Drop = { x: number; y: number; vy: number; mass: number; stuck: number; phase: number; trail: number[]; place: number; finishedAt: number };
type Stats = { races: number; wins: number };

const ordinal = (n: number) => tx(`${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`, `${n}.`);

export default function RaindropRace() {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [stats, setStats] = useLocalStorage<Stats>(STATS_KEY, { races: 0, wins: 0 });
  const [layout, setLayout] = useState<LayoutName>("wide");
  const [phase, setPhase] = useState<"pick" | "race" | "done">("pick");
  const [pick, setPick] = useState<number | null>(null);
  const [tapsLeft, setTapsLeft] = useState(3);
  const [call, setCall] = useState(() => tx("Pick a raindrop. Any raindrop.", "Bir damla seç. Herhangi birini."));
  const [place, setPlace] = useState(0);
  const api = useRef<{ start: (p: number) => void; reset: () => void }>({ start: () => {}, reset: () => {} });
  const statsRef = useRef(stats);
  statsRef.current = stats;

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setLayout(e.contentRect.width < 620 ? "tall" : "wide"));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const { W, H } = LAYOUTS[layout];
    const START = 70, FINISH = H - 60;
    const el = canvas.current!;
    const ctx = sketchify(el.getContext("2d"))!;
    const reduced = prefersReducedMotion();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    el.width = W * dpr;
    el.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    let raf = 0;
    let last = performance.now();
    let drops: Drop[] = [];
    let beads: { x: number; y: number; r: number }[] = [];
    let racing = false;
    let mine = -1;
    let finished = 0;
    let lastCall = 0;
    let winnerAt = 0;
    let lastLeader = -1;
    let bg: HTMLCanvasElement | null = null;
    let c = { fg: "#eee", muted: "#999", accent: "#5cc6b8", bg: "#0b0b0c", dark: true };

    const readColors = () => {
      const s = getComputedStyle(el);
      const v = (n: string, f: string) => s.getPropertyValue(n).trim() || f;
      c = { fg: v("--fg", c.fg), muted: v("--muted", c.muted), accent: v("--game", c.accent), bg: v("--bg", c.bg), dark: window.matchMedia("(prefers-color-scheme: dark)").matches };
      bg = null;
    };
    readColors();
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", readColors);

    /** Rainy night through a window: blurred city lights, drawn once and reused. */
    const backdrop = () => {
      if (bg) return bg;
      bg = document.createElement("canvas");
      bg.width = W * dpr;
      bg.height = H * dpr;
      const b = sketchify(bg.getContext("2d"))!;
      b.scale(dpr, dpr);
      const g = b.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, c.dark ? "#0d1418" : "#dfe6e8");
      g.addColorStop(1, c.dark ? "#06090b" : "#c9d3d6");
      b.fillStyle = g;
      b.fillRect(0, 0, W, H);
      const lights = c.dark ? ["255,196,120", "120,200,190", "255,140,110", "200,210,255"] : ["120,140,150", "90,150,140", "160,120,100", "110,120,170"];
      for (let i = 0; i < 46; i++) {
        const x = (i * 137.5) % W, y = H * 0.35 + ((i * 89.3) % (H * 0.65)), r = 10 + ((i * 31) % 40);
        const col = lights[i % lights.length];
        const rg = b.createRadialGradient(x, y, 0, x, y, r);
        rg.addColorStop(0, `rgba(${col},${c.dark ? 0.32 : 0.22})`);
        rg.addColorStop(1, `rgba(${col},0)`);
        b.fillStyle = rg;
        b.beginPath();
        b.arc(x, y, r, 0, Math.PI * 2);
        b.fill();
      }
      return bg;
    };

    let taps = 3;
    let ripples: { x: number; y: number; t: number }[] = [];
    const reset = () => {
      taps = 3; ripples = []; setTapsLeft(3);
      drops = NAMES.map((_, i) => ({ x: (W / (NAMES.length + 1)) * (i + 1), y: START, vy: 0, mass: 1, stuck: 0, phase: Math.random() * 6, trail: [], place: 0, finishedAt: 0 }));
      beads = Array.from({ length: layout === "wide" ? 70 : 55 }, () => ({ x: 20 + Math.random() * (W - 40), y: START + 40 + Math.random() * (FINISH - START - 60), r: 1.5 + Math.random() * 3 }));
      racing = false;
      finished = 0;
      winnerAt = 0;
      lastLeader = -1;
    };
    reset();

    const say = (s: string, now: number) => { setCall(s); lastCall = now; };

    const step = (dt: number, now: number) => {
      for (const r of ripples) r.t += dt * 2;
      ripples = ripples.filter((r) => r.t < 1);
      if (!racing) return;
      for (let i = 0; i < drops.length; i++) {
        const d = drops[i];
        if (d.place) continue;
        if (d.stuck > 0) {
          d.stuck -= dt;
          d.vy *= 0.85;
          if (d.stuck <= 0 && i === mine && now - lastCall > 700) say(tx(`${NAMES[i]} breaks free!`, `${NAMES[i]} kurtuldu!`), now);
        } else {
          d.vy += (70 * d.mass - d.vy * 0.9) * dt;
          if (Math.random() < 0.55 * dt) {
            d.stuck = 0.25 + Math.random() * 0.9;
            if (now - lastCall > 900) say(i === mine ? tx(`Oh no. ${NAMES[i]} is stuck.`, `Eyvah. ${NAMES[i]} takıldı.`) : tx(`${NAMES[i]} has stalled on the glass.`, `${NAMES[i]} camda durakladı.`), now);
          }
        }
        d.y += d.vy * dt;
        d.x += Math.sin(now / 700 + d.phase) * 6 * dt + (Math.random() - 0.5) * 18 * dt;
        d.x = Math.max(16, Math.min(W - 16, d.x));
        if (d.trail.length === 0 || Math.abs(d.trail[d.trail.length - 1] - d.y) > 4) d.trail.push(d.x, d.y);
        // swallow beads of water on the way down: heavier drops run faster
        beads = beads.filter((b) => {
          if (Math.hypot(b.x - d.x, b.y - d.y) < 7 + d.mass * 2 + b.r) {
            d.mass += b.r * 0.06;
            d.vy += 20;
            if (b.r > 3.6 && now - lastCall > 900) say(tx(`${NAMES[i]} swallows a droplet and surges!`, `${NAMES[i]} bir damlayı yuttu ve hızlandı!`), now);
            return false;
          }
          return true;
        });
        if (d.y >= FINISH) {
          finished += 1;
          d.place = finished;
          d.finishedAt = now;
          d.y = FINISH;
          if (finished === 1) {
            winnerAt = now;
            say(i === mine ? tx(`${NAMES[i]} wins! Your drop wins!`, `${NAMES[i]} kazandı! Senin damlan kazandı!`) : tx(`${NAMES[i]} wins it.`, `${NAMES[i]} kazandı.`), now);
            play(i === mine ? "chord" : "thud");
          }
        }
      }
      // commentary on the leader
      const order = drops.map((d, i) => [i, d.place ? 1e6 - d.place : d.y] as const).sort((a, b) => b[1] - a[1]);
      const leader = order[0][0];
      if (!finished && leader !== lastLeader && now - lastCall > 1300) {
        lastLeader = leader;
        const gap = drops[order[0][0]].y - drops[order[1][0]].y;
        say(gap < 12 ? tx(`${NAMES[order[0][0]]} and ${NAMES[order[1][0]]}, neck and neck!`, `${NAMES[order[0][0]]} ve ${NAMES[order[1][0]]} başa baş!`) : leader === mine ? tx(`Your drop, ${NAMES[leader]}, takes the lead!`, `Senin damlan ${NAMES[leader]} öne geçti!`) : tx(`${NAMES[leader]} takes the lead.`, `${NAMES[leader]} öne geçti.`), now);
        play("tick");
      }
      const lead = drops[leader];
      if (!finished && lead.y > START + (FINISH - START) * 0.8 && now - lastCall > 1500) say(tx("Final stretch!", "Son düzlük!"), now);
      // end a few seconds after the winner (or when all are home)
      if (finished && (finished === drops.length || now - winnerAt > 2500)) {
        let p = finished;
        const rest = drops.map((d, i) => [i, d] as const).filter(([, d]) => !d.place).sort((a, b) => b[1].y - a[1].y);
        for (const [, d] of rest) d.place = ++p;
        racing = false;
        const mp = drops[mine].place;
        setPlace(mp);
        const s = statsRef.current;
        setStats({ races: s.races + 1, wins: s.wins + (mp === 1 ? 1 : 0) });
        markPlayed("raindrop-race");
        window.setTimeout(() => setPhase("done"), 600);
      }
    };

    const draw = (now: number) => {
      ctx.drawImage(backdrop(), 0, 0, W, H);
      // finish line
      ctx.strokeStyle = c.muted;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(0, FINISH + 10);
      ctx.lineTo(W, FINISH + 10);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = c.muted;
      ctx.font = "500 11px 'JetBrains Mono', monospace";
      ctx.textAlign = "right";
      ctx.fillText(tx("FINISH", "BİTİŞ"), W - 12, FINISH + 26);
      // little beads of water
      for (const b of beads) {
        ctx.fillStyle = "rgba(255,255,255,0.18)";
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.5)";
        ctx.fillRect(b.x - b.r * 0.4, b.y - b.r * 0.5, 1, 1);
      }
      // wet trails
      for (const d of drops) {
        const t = d.trail;
        if (t.length < 4) continue;
        ctx.strokeStyle = "rgba(255,255,255,0.16)";
        ctx.lineWidth = 3 + d.mass;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(t[0], t[1]);
        for (let k = 2; k < t.length; k += 2) ctx.lineTo(t[k], t[k + 1]);
        ctx.stroke();
      }
      ctx.lineWidth = 1;
      // taps on the glass
      for (const r of ripples) {
        ctx.strokeStyle = c.accent; ctx.lineWidth = 2; ctx.globalAlpha = Math.max(0, 1 - r.t);
        ctx.beginPath(); ctx.arc(r.x, r.y, 20 + r.t * 100, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // the racers
      drops.forEach((d, i) => {
        const r = 8 + d.mass * 2.6;
        const wob = reduced || racing ? 0 : Math.sin(now / 400 + d.phase) * 1.5;
        const x = d.x, y = d.y + wob;
        // the pen-drawn drop (its round part is 56% of the picture's width)
        if (!drawSprite(ctx, "drop", x, y - r * 0.35, (r * 2) / 0.56)) {
          ctx.fillStyle = "rgba(255,255,255,0.4)";
          ctx.beginPath();
          ctx.ellipse(x, y, r * 0.85, r * 1.1, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        if (i === mine) {
          ctx.strokeStyle = c.accent;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(x, y + r * 0.1, r * 1.35, r * 1.35, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.lineWidth = 1;
        }
        ctx.fillStyle = i === mine ? c.accent : "rgba(255,255,255,0.75)";
        ctx.font = `${i === mine ? 600 : 500} 12px 'JetBrains Mono', monospace`;
        ctx.textAlign = "center";
        ctx.fillText(NAMES[i], x, y - r - 10);
        if (d.place) ctx.fillText(ordinal(d.place), x, y + r + 18);
      });
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      step(dt, now);
      draw(now);
    };
    raf = requestAnimationFrame(frame);

    api.current = {
      start: (p: number) => { reset(); mine = p; racing = true; lastCall = performance.now(); play("whoosh"); },
      reset: () => { reset(); mine = -1; },
    };

    // pick by clicking a drop
    const onDown = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * H;
      if (racing) {
        // a tap on the glass: every drop near it shakes loose and gets a push
        if (taps <= 0) return;
        taps--; setTapsLeft(taps);
        ripples.push({ x, y, t: 0 });
        let helped = false;
        drops.forEach((d, i) => {
          if (d.place || Math.hypot(d.x - x, d.y - y) > 120) return;
          d.stuck = 0; d.vy += 70;
          if (i === mine) helped = true;
        });
        play("tap");
        say(helped ? tx("Tap! Your drop slides on.", "Tık! Damlan kaymaya devam ediyor.") : tx("Tap! That helped someone else.", "Tık! Bu başka birine yaradı."), performance.now());
        return;
      }
      const hit = drops.findIndex((d) => Math.hypot(d.x - x, d.y - y) < 34);
      if (hit >= 0) el.dispatchEvent(new CustomEvent("pickdrop", { detail: hit }));
    };
    el.addEventListener("pointerdown", onDown);

    return () => {
      cancelAnimationFrame(raf);
      mq.removeEventListener("change", readColors);
      el.removeEventListener("pointerdown", onDown);
    };
  }, [layout, setStats, setTapsLeft]);

  const choose = (i: number) => {
    if (phase !== "pick") return;
    setPick(i);
    setPhase("race");
    setCall(tx(`You picked ${NAMES[i]}. And they're off!`, `${NAMES[i]} damlasını seçtin. Ve başladılar!`));
    api.current.start(i);
  };

  // click on a drop, or press A–E / 1–5
  useEffect(() => {
    const el = canvas.current!;
    const onPick = (e: Event) => choose((e as CustomEvent<number>).detail);
    el.addEventListener("pickdrop", onPick);
    const onKey = (e: KeyboardEvent) => {
      if (phase !== "pick" || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = "abcde12345".indexOf(e.key.toLowerCase());
      if (k >= 0) { e.preventDefault(); choose(k % 5); }
    };
    window.addEventListener("keydown", onKey);
    return () => { el.removeEventListener("pickdrop", onPick); window.removeEventListener("keydown", onKey); };
  });

  const again = () => {
    api.current.reset();
    setPick(null);
    setCall(tx("Pick a raindrop. Any raindrop.", "Bir damla seç. Herhangi birini."));
    setPhase("pick");
  };

  return (
    <div className={`rr is-${layout}`} ref={wrap}>
      <canvas ref={canvas} className={`rr-canvas is-${layout}`} role="img" aria-label={tx("Five raindrops on a window, racing down the glass.", "Bir pencerede, camdan aşağı yarışan beş yağmur damlası.")} />
      {phase === "done" && pick !== null ? (
        <div className="rr-result">
          <Result
            slug="raindrop-race"
            eyebrow={tx(`You picked ${NAMES[pick]}`, `Seçtiğin: ${NAMES[pick]}`)}
            title={place === 1 ? tx("Your drop won!", "Damlan kazandı!") : place === 5 ? tx("Your drop came last.", "Damlan sonuncu oldu.") : tx(`Your drop came ${ordinal(place)}.`, `Damlan ${ordinal(place)} oldu.`)}
            stat={{ value: ordinal(place), label: tx("place", "sıra") }}
            onReplay={again}
            replayLabel={tx("Race again", "Tekrar yarıştır")}
            share={tx(`Doodad · Raindrop Race: my drop came ${ordinal(place)}. Lifetime record: ${stats.wins} wins from ${stats.races} races.`, `Doodad · Damla Yarışı: damlam ${ordinal(place)} oldu. Toplam: ${stats.races} yarışta ${stats.wins} galibiyet.`)}
          >
            <p className="lede">
              {place === 1 ? tx("Pure skill, obviously.", "Tamamen yetenek, belli.") : tx("It's entirely luck. That's what makes losing so personal.", "Tamamen şans. Kaybetmeyi bu kadar kişisel yapan da bu.")}{" "}
              {tx(`You've won ${stats.wins} of ${stats.races} ${stats.races === 1 ? "race" : "races"}`, `${stats.races} yarışın ${stats.wins} tanesini kazandın`)}
              {stats.races >= 5 ? tx(`, about ${Math.round((stats.wins / stats.races) * 100)}% (luck alone would give you 20%)`, `, yaklaşık %${Math.round((stats.wins / stats.races) * 100)} (sadece şansla %20 olurdu)`) : ""}.
            </p>
          </Result>
        </div>
      ) : (
        <>
          <p className="rr-call" aria-live="polite">{call}</p>
          <div className="rr-picks" role="group" aria-label={tx("Pick a raindrop", "Bir damla seç")}>
            {NAMES.map((n, i) => (
              <button key={n} type="button" className={`rr-pick ${pick === i ? "is-on" : ""}`} onClick={() => choose(i)} disabled={phase !== "pick"} aria-pressed={pick === i}>
                <span className="mono">{n}</span>
              </button>
            ))}
          </div>
          <p className="game-note mono">{phase === "pick" ? tx("Click a drop, or press A–E. During the race you get 3 taps on the glass: a tap frees and pushes every drop near it, rivals too.", "Bir damlaya tıkla ya da A–E tuşlarına bas. Yarışta camı 3 kez tıklatabilirsin: tıklama yakınındaki her damlayı kurtarır ve iter, rakipleri de.") : tx(`Taps left: ${"●".repeat(tapsLeft)}${"○".repeat(3 - tapsLeft)} · tap near your drop when it stalls`, `Kalan tıklama: ${"●".repeat(tapsLeft)}${"○".repeat(3 - tapsLeft)} · damlan takılınca yakınına tıkla`)}</p>
        </>
      )}
    </div>
  );
}
