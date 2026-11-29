import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { tx } from "../../lib/i18n";
import { markPlayed } from "../../lib/progress";
import { nudge, sparkle } from "../../lib/celebrate";
import { play, playNote } from "../../lib/sound";
import { readBest, saveBest, useOnStart } from "../_kit";

export const BEST_KEY = "echo:best";
const UNIT = 0.3; // seconds per short gap
const NOTES = [392, 440, 523.25, 587.33, 659.25];

type Pattern = { gaps: number[]; notes: number[] };

function makePattern(round: number): Pattern {
  const beats = Math.min(10, 3 + round);
  const choices = round < 3 ? [1, 2] : round < 6 ? [1, 1.5, 2] : [0.5, 1, 1.5, 2];
  const gaps = Array.from({ length: beats - 1 }, () => choices[Math.floor(Math.random() * choices.length)]);
  const notes = Array.from({ length: beats }, () => NOTES[Math.floor(Math.random() * NOTES.length)]);
  return { gaps, notes };
}

export default function Echo() {
  const [phase, setPhase] = useState<"ready" | "listen" | "yours" | "judge" | "done">("ready");
  const [round, setRound] = useState(0);
  const [lives, setLives] = useState(3);
  const [lit, setLit] = useState(false);
  const [taps, setTaps] = useState<number[]>([]);
  const [verdict, setVerdict] = useState<{ ok: boolean; errs: number[] } | null>(null);
  const [nb, setNb] = useState(false);
  const pat = useRef<Pattern>(makePattern(0));
  const timers = useRef<number[]>([]);
  const pad = useRef<HTMLButtonElement>(null);
  const clear = () => { timers.current.forEach((t) => window.clearTimeout(t)); timers.current = []; };
  useEffect(() => clear, []);

  const flash = (note: number) => { playNote(note, 0.3); setLit(true); timers.current.push(window.setTimeout(() => setLit(false), 140)); };

  const listen = (r: number, fresh: boolean) => {
    clear();
    if (fresh) pat.current = makePattern(r);
    setTaps([]); setVerdict(null); setPhase("listen");
    let at = 700;
    pat.current.notes.forEach((n, i) => {
      timers.current.push(window.setTimeout(() => flash(n), at));
      at += (pat.current.gaps[i] ?? 0) * UNIT * 1000;
    });
    timers.current.push(window.setTimeout(() => { setPhase("yours"); pad.current?.focus({ preventScroll: true }); }, at + 350));
  };

  const tap = () => {
    if (phase !== "yours") return;
    const now = performance.now() / 1000;
    const next = [...taps, now];
    flash(pat.current.notes[taps.length] ?? NOTES[0]);
    setTaps(next);
    if (next.length === pat.current.notes.length) judge(next);
  };

  const judge = (t: number[]) => {
    const errs = pat.current.gaps.map((g, i) => Math.abs(t[i + 1] - t[i] - g * UNIT) / (g * UNIT));
    const mean = errs.reduce((a, b) => a + b, 0) / Math.max(1, errs.length);
    const ok = Math.max(...errs, 0) < 0.42 && mean < 0.22;
    setVerdict({ ok, errs });
    if (ok) sparkle(pad.current); else nudge(pad.current);
    setPhase("judge");
    play(ok ? "success" : "thud");
    timers.current.push(window.setTimeout(() => {
      if (ok) { setRound(round + 1); listen(round + 1, true); return; }
      if (lives - 1 <= 0) {
        setNb(saveBest(BEST_KEY, round));
        markPlayed("echo");
        setPhase("done");
        return;
      }
      setLives(lives - 1);
      listen(round, false);
    }, 1300));
  };

  useOnStart(() => { if (phase === "ready") listen(0, true); });

  // Space taps too
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.key === " " || e.key === "Enter") && !e.repeat && phase === "yours") { e.preventDefault(); tap(); } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  if (phase === "done") {
    return (
      <Result
        slug="echo"
        eyebrow={nb ? tx("Out of tries · new best", "Hak bitti · yeni rekor") : tx("Out of tries", "Hak bitti")}
        title={round >= 7 ? tx("Perfect rhythm.", "Kusursuz ritim.") : round >= 4 ? tx("A good ear.", "İyi bir kulak.") : tx("Keep tapping.", "Vurmaya devam.")}
        stat={{ value: String(round), label: tx("rhythms echoed", "ritim tekrarlandı") }}
        onReplay={() => { setRound(0); setLives(3); setPhase("ready"); }}
        share={tx(`Doodad · Echo: I echoed ${round} rhythms.`, `Doodad · Yankı: ${round} ritmi tekrarladım.`)}
      >
        <p className="lede">{tx(`Your best is ${readBest(BEST_KEY)}. Each rhythm is one beat longer than the last.`, `Rekorun ${readBest(BEST_KEY)}. Her ritim bir öncekinden bir vuruş uzun.`)}</p>
      </Result>
    );
  }

  const n = pat.current.notes.length;
  const total = pat.current.gaps.reduce((a, b) => a + b, 0);
  const pos = (i: number) => (pat.current.gaps.slice(0, i).reduce((a, b) => a + b, 0) / Math.max(total, 1)) * 100;
  const tpos = (i: number) => (taps.length > 1 ? ((taps[i] - taps[0]) / (total * UNIT)) * 100 : 0);

  return (
    <div className="kit echo">
      <div className="kit-hud mono">
        <span>{tx("Rhythm", "Ritim")} <b>{round + 1}</b> · {n} {tx("beats", "vuruş")}</span>
        <span>{"●".repeat(lives)}{"○".repeat(3 - lives)}</span>
      </div>
      <div className="echo-stage">
        <button ref={pad} type="button" className={`echo-pad ${lit ? "is-lit" : ""} ${phase === "yours" ? "is-yours" : ""}`} onPointerDown={(e) => { e.preventDefault(); if (phase === "ready") listen(0, true); else tap(); }}>
          <span>{phase === "ready" ? tx("Get ready", "Hazır ol") : phase === "listen" ? tx("Listen…", "Dinle…") : phase === "yours" ? tx("Your turn: tap", "Sıra sende: vur") : verdict?.ok ? tx("Yes!", "Evet!") : tx("Not quite", "Tam değil")}</span>
        </button>
        <div className="echo-line" aria-hidden>
          {Array.from({ length: n }, (_, i) => <i key={i} className="echo-dot" style={{ left: `${pos(i)}%` }} />)}
          {taps.map((_, i) => <i key={`t${i}`} className={`echo-tap ${verdict && i > 0 && verdict.errs[i - 1] > 0.42 ? "is-off" : ""}`} style={{ left: `${Math.min(104, tpos(i))}%` }} />)}
        </div>
      </div>
      <p className="kit-note game-note mono" aria-live="polite">
        {phase === "ready" ? tx("You'll hear and see a rhythm. Tap it back with the same gaps. Space works too.", "Bir ritim duyacak ve göreceksin. Aynı aralıklarla geri vur. Boşluk tuşu da olur.") : phase === "judge" && verdict ? (verdict.ok ? tx("Echoed. Next one is longer.", "Tekrarlandı. Sıradaki daha uzun.") : tx("The gaps were off. Listen again.", "Aralıklar kaydı. Tekrar dinle.")) : tx("The top dots are the beats; your taps appear below them.", "Üstteki noktalar vuruşlar; senin vuruşların altta çıkar.")}
      </p>
    </div>
  );
}
