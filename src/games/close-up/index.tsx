import { useEffect, useMemo, useRef, useState } from "react";
import Result from "../../components/Result";
import { tx } from "../../lib/i18n";
import { markPlayed } from "../../lib/progress";
import { nudge, sparkle } from "../../lib/celebrate";
import { play } from "../../lib/sound";
import { readBest, saveBest } from "../_kit";

export const BEST_KEY = "close-up:best";
const ROUNDS = 10;
const ZOOM_TIME = 12; // seconds to zoom all the way out

// the pen drawings on the site, and what they show
const THINGS: [string, string, string][] = [
  ["hold", "A big button", "Büyük bir düğme"], ["orbit", "A planet", "Bir gezegen"], ["sprout", "A potted plant", "Saksıda bitki"],
  ["dots", "A screen", "Bir ekran"], ["elevator", "An elevator", "Bir asansör"], ["clock", "A stopwatch", "Bir kronometre"],
  ["plane", "A paper plane", "Kâğıt uçak"], ["pixel", "A magnifying glass", "Bir büyüteç"], ["rain", "A rainy window", "Yağmurlu pencere"],
  ["line", "A pencil and ruler", "Kalem ve cetvel"], ["stack", "A stack of books", "Kitap yığını"], ["beat", "A drum pad", "Davul pedi"],
  ["pole", "A broom", "Bir süpürge"], ["mix", "A paint palette", "Boya paleti"], ["ants", "An ant", "Bir karınca"],
  ["traffic", "A traffic light", "Trafik lambası"], ["tones", "A keyboard", "Bir klavye"], ["bubbles", "Bubble wrap", "Balonlu naylon"],
  ["tea", "A glass of tea", "Bir bardak çay"], ["gull", "A seagull", "Bir martı"], ["park", "A car", "Bir araba"],
  ["skip", "A pond", "Bir gölet"], ["domino", "Dominoes", "Domino taşları"], ["sock", "Socks", "Çoraplar"],
  ["wheel", "A prize wheel", "Bir çark"], ["moth", "A moth", "Bir pervane"],
];

type Q = { answer: number; options: number[]; ox: number; oy: number };
function makeQuestions(): Q[] {
  const order = THINGS.map((_, i) => i).sort(() => Math.random() - 0.5).slice(0, ROUNDS);
  return order.map((answer) => {
    const others = THINGS.map((_, i) => i).filter((i) => i !== answer).sort(() => Math.random() - 0.5).slice(0, 3);
    return { answer, options: [answer, ...others].sort(() => Math.random() - 0.5), ox: 35 + Math.random() * 30, oy: 35 + Math.random() * 30 };
  });
}

export default function CloseUp() {
  const [qs, setQs] = useState(makeQuestions);
  const [i, setI] = useState(0);
  const [t, setT] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [points, setPoints] = useState(0);
  const [right, setRight] = useState(0);
  const [end, setEnd] = useState<{ p: number; r: number; nb: boolean } | null>(null);
  const start = useRef(performance.now());
  const q = qs[i];
  const base = import.meta.env.BASE_URL;

  useEffect(() => {
    if (pick !== null || end) return;
    start.current = performance.now();
    let raf = 0;
    const tick = () => { setT(Math.min(1, (performance.now() - start.current) / 1000 / ZOOM_TIME)); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [i, pick, end]);

  const zoom = useMemo(() => 9 * Math.pow(1 / 9, Math.min(1, t)), [t]);

  const choose = (opt: number) => {
    if (pick !== null) return;
    setPick(opt);
    const ok = opt === q.answer;
    const pts = ok ? Math.max(10, Math.round(100 * (1 - t))) : 0;
    if (ok) { setPoints((p) => p + pts); setRight((r) => r + 1); }
    (ok ? sparkle : nudge)(document.querySelector(".cu-frame"));
    play(ok ? "success" : "thud");
    window.setTimeout(() => {
      if (i + 1 >= ROUNDS) {
        const total = points + pts;
        const nb = saveBest(BEST_KEY, total);
        markPlayed("close-up");
        play(nb ? "chord" : "reveal");
        setEnd({ p: total, r: right + (ok ? 1 : 0), nb });
        return;
      }
      setPick(null); setT(0); setI(i + 1);
    }, 1400);
  };

  if (end) {
    return (
      <Result
        slug="close-up"
        eyebrow={end.nb ? tx("Ten pictures · new best", "On resim · yeni rekor") : tx("Ten pictures", "On resim")}
        title={end.p >= 700 ? tx("Eagle-eyed.", "Kartal gözlü.") : end.p >= 400 ? tx("Good guessing.", "İyi tahmin.") : tx("Up close, everything is strange.", "Yakından her şey tuhaf.")}
        stat={{ value: String(end.p), label: tx(`points · ${end.r}/10 right`, `puan · ${end.r}/10 doğru`) }}
        onReplay={() => { setEnd(null); setQs(makeQuestions()); setI(0); setT(0); setPick(null); setPoints(0); setRight(0); }}
        share={tx(`Doodad · Close Up: ${end.p} points, ${end.r}/10 right.`, `Doodad · Yakın Plan: ${end.p} puan, ${end.r}/10 doğru.`)}
      >
        <p className="lede">{tx(`Your best is ${readBest(BEST_KEY)}. Guess earlier for more points.`, `Rekorun ${readBest(BEST_KEY)}. Erken tahmin et, daha çok puan al.`)}</p>
      </Result>
    );
  }

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Picture", "Resim")} <b>{i + 1}</b> / {ROUNDS}</span><span>{tx("Points", "Puan")} <b>{points}</b> · +{pick === null ? Math.max(10, Math.round(100 * (1 - t))) : 0}</span></div>
      <div className="cu-frame">
        <img
          className="cu-img ink"
          src={`${base}art/${THINGS[q.answer][0]}.webp`}
          alt=""
          draggable={false}
          style={{ transform: `scale(${pick !== null ? 1 : zoom})`, transformOrigin: `${q.ox}% ${q.oy}%`, transition: pick !== null ? "transform 0.6s var(--ease)" : "none" }}
        />
        <div className="cu-bar" style={{ transform: `scaleX(${1 - t})` }} />
      </div>
      <div className="cu-options" role="group" aria-label={tx("What is it?", "Bu ne?")}>
        {q.options.map((o) => (
          <button key={o} type="button" className={`cu-opt ${pick !== null && o === q.answer ? "is-right" : ""} ${pick === o && o !== q.answer ? "is-wrong" : ""}`} onClick={() => choose(o)} disabled={pick !== null}>
            {tx(THINGS[o][1], THINGS[o][2])}
          </button>
        ))}
      </div>
      <p className="kit-note game-note mono">{tx("The picture slowly zooms out. Guess what it is; earlier guesses score more.", "Resim yavaşça uzaklaşıyor. Ne olduğunu tahmin et; erken tahmin daha çok puan.")}</p>
    </div>
  );
}
