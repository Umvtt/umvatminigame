import { useCallback, useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { formatSeconds } from "../../lib/format";
import { markPlayed } from "../../lib/progress";
import { play } from "../../lib/sound";
import { gameArt } from "../../lib/sprites";
import { tx } from "../../lib/i18n";

/** What the page says while you hold, by second. Later lines replace earlier ones. */
const LINES = (): [number, string][] => tx<[number, string][]>([
  [0, "Good. Now keep holding."],
  [3, "Nice. You can stop now."],
  [6, "Seriously. Nothing else happens."],
  [10, "Your thumb must be getting tired."],
  [15, "Wouldn't you rather be doing something else?"],
  [21, "Let go and I'll tell you a secret."],
  [27, "Okay, the secret: there is no secret."],
  [33, "What if the button doesn't want to be held?"],
  [40, "Consider: letting go is also a kind of strength."],
  [48, "This is the part where most people stop."],
  [56, "It's trying to get away. Look at it."],
  [66, "Release now and receive one (1) imaginary star. ★"],
  [78, "Fine. Keep your imaginary star."],
  [88, "I'm going to count down from ten."],
  ...Array.from({ length: 11 }, (_, i) => [90 + i, i < 10 ? `${10 - i}…` : "…zero. Oh. You're still here."] as [number, string]),
  [106, "Okay. Respect."],
  [125, "Two minutes. That's a long time to want nothing."],
  [150, "Do you have somewhere to be?"],
  [180, "Three minutes. That's longer than a lot of pop songs."],
  [215, "Are you even still there? Hold to confirm. (You are.)"],
  [250, "At this point the button is holding you."],
  [300, "Five minutes. You win. There is nothing more. Truly."],
  [330, "…except this sentence."],
  [360, "And this one. Sorry."],
  [420, "Seven minutes. Go stretch. After you let go."],
], [
  [0, "Güzel. Şimdi basılı tut."],
  [3, "Tamam. Artık bırakabilirsin."],
  [6, "Cidden. Başka bir şey olmayacak."],
  [10, "Parmağın yorulmuştur."],
  [15, "Başka bir şey yapmak istemez miydin?"],
  [21, "Bırakırsan sana bir sır söyleyeceğim."],
  [27, "Peki, sır şu: sır falan yok."],
  [33, "Ya tuş tutulmak istemiyorsa?"],
  [40, "Düşün: bırakmak da bir tür güçtür."],
  [48, "Çoğu kişi burada bırakıyor."],
  [56, "Kaçmaya çalışıyor. Baksana."],
  [66, "Şimdi bırak, bir (1) hayali yıldız kazan. ★"],
  [78, "Peki. Hayali yıldızın sende kalsın."],
  [88, "Ondan geriye sayacağım."],
  ...Array.from({ length: 11 }, (_, i) => [90 + i, i < 10 ? `${10 - i}…` : "…sıfır. Aa. Hâlâ buradasın."] as [number, string]),
  [106, "Tamam. Saygı duydum."],
  [125, "İki dakika. Hiçbir şey istemek için uzun bir süre."],
  [150, "Bir yere yetişmen gerekmiyor mu?"],
  [180, "Üç dakika. Çoğu şarkıdan uzun."],
  [215, "Hâlâ orada mısın? Onaylamak için basılı tut. (Tutuyorsun.)"],
  [250, "Artık tuş seni tutuyor."],
  [300, "Beş dakika. Kazandın. Daha fazlası yok. Gerçekten."],
  [330, "…bu cümle hariç."],
  [360, "Bir de bu. Kusura bakma."],
  [420, "Yedi dakika. Git biraz gerin. Bıraktıktan sonra."],
]);

/** Interruptions that slide in at certain times. None of them are real. */
type Toast = { at: number; until: number; app: string; title: string; body: string };
const TOASTS = (): Toast[] => tx<Toast[]>([
  { at: 16, until: 22, app: "Messages", title: "1 new message", body: "“hey are you free right now?”" },
  { at: 42, until: 48, app: "Battery", title: "Battery low", body: "2% remaining. Probably." },
  { at: 70, until: 76, app: "System", title: "Update available", body: "Release the button to install." },
  { at: 140, until: 147, app: "Reminders", title: "Drink some water", body: "Requires both hands." },
  { at: 200, until: 207, app: "Doorbell", title: "Someone is at the door", body: "Or not. Hard to say without letting go." },
], [
  { at: 16, until: 22, app: "Mesajlar", title: "1 yeni mesaj", body: "“müsait misin şu an?”" },
  { at: 42, until: 48, app: "Pil", title: "Pil zayıf", body: "%2 kaldı. Galiba." },
  { at: 70, until: 76, app: "Sistem", title: "Güncelleme var", body: "Yüklemek için tuşu bırak." },
  { at: 140, until: 147, app: "Anımsatıcılar", title: "Su iç", body: "İki el gerekir." },
  { at: 200, until: 207, app: "Kapı zili", title: "Kapıda biri var", body: "Ya da yok. Bırakmadan bilemezsin." },
]);

const MILESTONES = (): [number, string][] => tx<[number, string][]>(
  [[10, "10 seconds"], [30, "30 seconds"], [60, "One minute"], [120, "Two minutes"], [300, "Five minutes"]],
  [[10, "10 saniye"], [30, "30 saniye"], [60, "Bir dakika"], [120, "İki dakika"], [300, "Beş dakika"]],
);

const RANKS = (): [number, string][] => tx<[number, string][]>([
  [0, "Gave in immediately"],
  [5, "Easily tempted"],
  [15, "Moderately stubborn"],
  [30, "Remarkably stubborn"],
  [60, "Unbudgeable"],
  [120, "Geological"],
  [300, "A legend, frankly"],
], [
  [0, "Hemen pes etti"],
  [5, "Kolay kandırılır"],
  [15, "Biraz inatçı"],
  [30, "Epey inatçı"],
  [60, "Yerinden oynamaz"],
  [120, "Jeolojik"],
  [300, "Açıkçası bir efsane"],
]);

const rankOf = (s: number) => [...RANKS()].reverse().find(([t]) => s >= t)![1];
const lineAt = (s: number) => [...LINES()].reverse().find(([t]) => s >= t)![1];

export default function DontLetGo() {
  const [best, setBest] = useLocalStorage("dont-let-go:best", 0);
  const [phase, setPhase] = useState<"idle" | "holding" | "done">("idle");
  const [elapsed, setElapsed] = useState(0);
  const [prevBest, setPrevBest] = useState(best);
  const [flash, setFlash] = useState<string | null>(null);
  const reduced = useReducedMotion();
  const startAt = useRef(0);
  const raf = useRef(0);
  const holding = useRef(false);
  const passed = useRef(new Set<string>());
  const button = useRef<HTMLButtonElement>(null);
  const flashTimer = useRef(0);

  const announce = useCallback((text: string) => {
    setFlash(text);
    window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setFlash(null), 2200);
  }, []);

  const tick = useCallback(() => {
    const s = (performance.now() - startAt.current) / 1000;
    setElapsed(s);
    for (const [t, label] of MILESTONES()) {
      if (s >= t && !passed.current.has(label)) {
        passed.current.add(label);
        announce(label);
        play("milestone");
      }
    }
    for (const t of TOASTS()) {
      if (s >= t.at && !passed.current.has(t.title)) {
        passed.current.add(t.title);
        play("blip");
      }
    }
    raf.current = requestAnimationFrame(tick);
  }, [announce]);

  const start = useCallback(() => {
    if (holding.current) return;
    holding.current = true;
    passed.current = new Set();
    setPrevBest(best);
    startAt.current = performance.now();
    setElapsed(0);
    setFlash(null);
    setPhase("holding");
    play("tap");
    raf.current = requestAnimationFrame(tick);
  }, [tick, best]);

  const stop = useCallback(() => {
    if (!holding.current) return;
    holding.current = false;
    cancelAnimationFrame(raf.current);
    const s = (performance.now() - startAt.current) / 1000;
    setElapsed(s);
    if (s < 1) {
      // a tap isn't a hold: go back quietly
      setPhase("idle");
      announce(tx("That was a tap. Hold it down.", "Bu bir dokunuştu. Basılı tut."));
      return;
    }
    setPhase("done");
    markPlayed("dont-let-go");
    play(s > best ? "chord" : "thud");
    if (s > best) setBest(s);
  }, [best, setBest, announce]);

  // a new personal best, mid-hold
  useEffect(() => {
    if (phase === "holding" && prevBest > 1 && elapsed > prevBest && !passed.current.has("best")) {
      passed.current.add("best");
      announce(tx("New personal best", "Yeni kişisel rekor"));
      play("success");
    }
  }, [elapsed, phase, prevBest, announce]);

  // switching tabs or windows counts as letting go
  useEffect(() => {
    const onHide = () => stop();
    const onVis = () => document.visibilityState === "hidden" && stop();
    window.addEventListener("blur", onHide);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("blur", onHide);
      document.removeEventListener("visibilitychange", onVis);
      cancelAnimationFrame(raf.current);
      window.clearTimeout(flashTimer.current);
    };
  }, [stop]);

  const again = () => {
    setPhase("idle");
    setElapsed(0);
    window.setTimeout(() => button.current?.focus({ preventScroll: true }), 0);
  };

  if (phase === "done") {
    const isBest = elapsed >= best - 0.001 && elapsed > prevBest;
    return (
      <Result
        slug="dont-let-go"
        eyebrow={isBest ? tx("You let go · new personal best", "Bıraktın · yeni kişisel rekor") : tx("You let go", "Bıraktın")}
        title={rankOf(elapsed)}
        stat={{ value: formatSeconds(elapsed), label: tx("held", "dayandın") }}
        onReplay={again}
        replayLabel={tx("Hold again", "Yine tut")}
        share={tx(`Doodad · Don't Let Go: I held on for ${formatSeconds(elapsed)}. Rank: ${rankOf(elapsed)}.`, `Doodad · Bırakma: ${formatSeconds(elapsed)} dayandım. Unvan: ${rankOf(elapsed)}.`)}
      >
        <p className="lede">
          {isBest
            ? prevBest > 1 ? tx(`That beats your old best of ${formatSeconds(prevBest)}.`, `Eski rekorun ${formatSeconds(prevBest)} idi, onu geçtin.`) : tx("Your first record. Now beat it.", "İlk rekorun. Şimdi onu geç.")
            : tx(`Your best is still ${formatSeconds(best)}. ${best - elapsed < 10 ? "So close." : ""}`, `Rekorun hâlâ ${formatSeconds(best)}. ${best - elapsed < 10 ? "Çok yaklaştın." : ""}`)}
          {" "}{tx("The page's last words to you were:", "Sayfanın sana son sözü:")} “{lineAt(elapsed)}”
        </p>
      </Result>
    );
  }

  const isHolding = phase === "holding";
  const toast = isHolding ? TOASTS().find((t) => elapsed >= t.at && elapsed < t.until) : undefined;
  // after ~55s the button starts trying to wander off (you keep holding it anyway)
  const restless = isHolding && !reduced && elapsed > 55 ? Math.min(1, (elapsed - 55) / 20) : 0;
  const drift = restless
    ? { translate: `${(Math.sin(elapsed * 1.3) * 12 * restless).toFixed(1)}px ${(Math.cos(elapsed * 0.9) * 7 * restless).toFixed(1)}px` }
    : undefined;
  const minute = Math.floor(elapsed / 60);
  const ring = (elapsed % 60) / 60;

  return (
    <div className="dlg">
      <div className="dlg-readout">
        <div className={`dlg-time mono ${isHolding ? "is-live" : ""}`}>{formatSeconds(elapsed)}</div>
        <p key={isHolding ? lineAt(elapsed) : "idle"} className="dlg-line" aria-live="polite">
          {isHolding ? lineAt(elapsed) : tx("Press and hold. Mouse, finger, or the space bar.", "Bas ve basılı tut. Fare, parmak ya da boşluk tuşu.")}
        </p>
      </div>

      <div className={`dlg-pad ${isHolding ? "is-holding" : ""}`}>
        <svg className="dlg-ring" viewBox="0 0 220 220" aria-hidden>
          <circle cx="110" cy="110" r="104" className="dlg-ring-track" />
          {[10, 30].map((s) => {
            const a = (s / 60) * Math.PI * 2;
            return <line key={s} className="dlg-ring-mark" x1={110 + Math.cos(a) * 99} y1={110 + Math.sin(a) * 99} x2={110 + Math.cos(a) * 109} y2={110 + Math.sin(a) * 109} />;
          })}
          <circle cx="110" cy="110" r="104" className="dlg-ring-fill" pathLength={1} style={{ strokeDashoffset: isHolding ? 1 - ring : 1 }} />
        </svg>
        <button
          ref={button}
          type="button"
          className={`dlg-button ${isHolding ? "is-holding" : ""} ${restless > 0.2 ? "is-restless" : ""}`}
          style={drift}
          onPointerDown={(e) => { if (e.button !== 0 && e.pointerType === "mouse") return; e.currentTarget.setPointerCapture(e.pointerId); start(); }}
          onPointerUp={stop}
          onPointerCancel={stop}
          onLostPointerCapture={stop}
          onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); start(); } }}
          onKeyUp={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); stop(); } }}
          onContextMenu={(e) => e.preventDefault()}
          aria-pressed={isHolding}
          aria-label={isHolding ? tx("Holding. Release to stop.", "Basılı. Durdurmak için bırak.") : tx("Hold", "Tut")}
        >
          <img className="dlg-art ink" src={gameArt("button-base")} alt="" draggable={false} />
          <span className="dlg-cap-mask" aria-hidden>
            <span className="dlg-cap">
              <img className="ink" src={gameArt("button-cap")} alt="" draggable={false} />
            </span>
          </span>
          <span className="dlg-button-label">{isHolding ? (minute > 0 ? tx(`Minute ${minute + 1}`, `${minute + 1}. dakika`) : tx("Holding", "Tutuyorsun")) : tx("Hold", "Tut")}</span>
        </button>
      </div>

      <div className="dlg-foot mono">
        <span>{isHolding ? tx("Don't let go.", "Bırakma.") : best > 0 ? tx("Your best", "Rekorun") : tx("No record yet", "Henüz rekor yok")}</span>
        <span>{best > 0 ? formatSeconds(isHolding ? Math.max(best, elapsed) : best) : "—"}</span>
      </div>

      <div className="dlg-flash" aria-live="assertive">
        {flash && <span key={flash} className="mono">{flash}</span>}
      </div>

      {toast && (
        <div key={toast.title} className="dlg-toast" role="status">
          <span className="dlg-toast-app mono"><i aria-hidden />{toast.app}<span>{tx("now", "şimdi")}</span></span>
          <strong>{toast.title}</strong>
          <span className="dlg-toast-body">{toast.body}</span>
        </div>
      )}
    </div>
  );
}
