import { useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { clock } from "../../lib/format";
import { markPlayed } from "../../lib/progress";
import { play } from "../../lib/sound";
import { readNumber, writeJSON } from "../../lib/storage";
import { GROWN_KEY, STAGES, stageIndex } from "./stages";
import { tx } from "../../lib/i18n";

const SETTLE_MS = 2500; // after a disturbance, growth pauses this long
const GRACE_MS = 1200; // ignore whatever brought you here
const HUSH = () => tx(
  ["Shh.", "It flinched.", "Hands off.", "It was almost asleep.", "Patience.", "Too much.", "It felt that.", "Stillness, please."],
  ["Şşş.", "İrkildi.", "Elini çek.", "Neredeyse uyuyordu.", "Sabır.", "Fazla oldu.", "Bunu hissetti.", "Kıpırdama lütfen."],
);
const STAGE_NEWS = () => tx(
  ["", "It sprouted.", "A proper little seedling now.", "Look at it go.", "There's a bud.", "It's flowering.", "Full bloom. You did this by doing nothing."],
  ["", "Filizlendi.", "Artık düzgün bir fide.", "Bak nasıl büyüyor.", "Bir tomurcuk var.", "Çiçek açıyor.", "Tam çiçekte. Bunu hiçbir şey yapmayarak başardın."],
);

const save = (v: number) => writeJSON(GROWN_KEY, Math.round(v));
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** The plant, drawn from how long it has grown (in seconds of stillness). */
function Plant({ g }: { g: number }) {
  const stem = 10 + clamp01(g / 480) * 150;
  const base = 214;
  const top = base - stem;
  const lean = Math.min(9, g / 45);
  const stemPath = `M110 ${base} C110 ${base - stem * 0.35} ${110 - lean} ${base - stem * 0.7} 110 ${top}`;
  // first leaf at 40s, then another every minute or so, up to six
  const pairs = g < 40 ? 0 : Math.min(6, Math.floor((g - 40) / 65) + 1);
  const bud = clamp01((g - 300) / 180);
  const bloom = clamp01((g - 480) / 240);

  return (
    <svg className="plant" viewBox="0 0 220 300" aria-hidden>
      {/* pot */}
      <path className="pot" d="M66 220 H154 L145 282 H75 Z" />
      <path className="pot-rim" d="M60 214 H160 V224 H60 Z" />
      <path className="pot-line" d="M71 246 H149" />
      <ellipse className="soil" cx="110" cy="216" rx="46" ry="3.5" />
      {g < 20 ? (
        <g className="seed-wrap">
          <ellipse className="seed" cx="110" cy="213" rx={4 + g / 10} ry={3 + g / 14} />
          <path className="seed-line" d={`M110 ${210 - g / 6} v-2`} />
        </g>
      ) : (
        <g className="plant-body">
          <path className="stem" d={stemPath} />
          {Array.from({ length: pairs }, (_, i) => {
            const y = base - 10 - (i + 1) * (stem / 7.5);
            const s = 0.6 + clamp01((g - 40 - i * 65) / 160) * 0.75 - i * 0.05;
            const side = i % 2 ? 1 : -1;
            return (
              <g key={i} className="leaf-wrap" transform={`translate(${110 - lean * (1 - (i + 1) / 7) * 0.6} ${y}) scale(${side * s} ${s}) rotate(${-8 + i * 3})`}>
                <g className="leaf-in">
                  <path className="leaf" d="M0 0 C8 -2 24 -10 28 -24 C13 -24 2 -13 0 0 Z" />
                  <path className="vein" d="M1 -1 C9 -7 17 -14 25 -22" />
                </g>
              </g>
            );
          })}
          {g < 110 && (
            <g transform={`translate(110 ${top + 4}) scale(${Math.min(1, 0.4 + g / 120)})`}>
              <path className="leaf" d="M0 0 C-6 -4 -13 -12 -11 -19 C-4 -15 0 -8 0 0 Z" />
              <path className="leaf" d="M0 0 C6 -4 13 -12 11 -19 C4 -15 0 -8 0 0 Z" />
            </g>
          )}
          {bud > 0 && bloom === 0 && <ellipse className="bud" cx="110" cy={top - 5} rx={3 + bud * 5} ry={4 + bud * 9} />}
          {bloom > 0 && (
            <g transform={`translate(110 ${top - 6})`} className="flower">
              {Array.from({ length: 8 }, (_, i) => (
                <ellipse
                  key={i}
                  className={`petal ${i % 2 ? "back" : ""}`}
                  rx={4 + bloom * 5.5}
                  ry={8 + bloom * 13}
                  transform={`rotate(${(i * 360) / 8 + 22}) translate(0 ${-(6 + bloom * 13)})`}
                />
              ))}
              <circle className="pistil" r={4 + bloom * 3.5} />
            </g>
          )}
          {g >= 720 && Array.from({ length: 3 }, (_, i) => (
            <ellipse key={i} className="falling" style={{ animationDelay: `${i * 2.3}s` }} cx={102 + i * 9} cy={top} rx="3" ry="6" />
          ))}
        </g>
      )}
    </svg>
  );
}

export default function LeaveItAlone() {
  const [grown, setGrown] = useState(() => readNumber(GROWN_KEY));
  const [streak, setStreak] = useState(0);
  const [touches, setTouches] = useState(0);
  const [hush, setHush] = useState<string | null>(() => tx("Okay. Now leave it alone.", "Tamam. Şimdi ona dokunma."));
  const [news, setNews] = useState<string | null>(null);
  const [shiver, setShiver] = useState(0);
  const [visible, setVisible] = useState(true);
  const [confirmReset, setConfirmReset] = useState(false);
  const scene = useRef<HTMLDivElement>(null);
  const settledAt = useRef(performance.now() + GRACE_MS);
  const mountedAt = useRef(performance.now());
  const grownRef = useRef(grown);
  grownRef.current = grown;
  const lastStage = useRef(stageIndex(grown));
  const counted = useRef(false);
  // the plant only starts paying attention once you press Start (or if play already began)
  const started = useRef(document.documentElement.dataset.playing !== "0");

  useEffect(() => {
    let lastHush = 0;
    const disturb = () => {
      const now = performance.now();
      if (!started.current || now - mountedAt.current < GRACE_MS) return;
      settledAt.current = now + SETTLE_MS;
      setStreak(0);
      if (now - lastHush > 900) {
        lastHush = now;
        setTouches((t) => t + 1);
        setHush(HUSH()[Math.floor(Math.random() * HUSH().length)]);
        setShiver((s) => s + 1);
        play("shh");
      }
    };
    // What counts as touching it: moving over its space, or clicking, typing or scrolling anywhere.
    // Moving the pointer elsewhere on the page is fine.
    const area = scene.current!;
    const onAreaMove = () => disturb();
    area.addEventListener("pointermove", onAreaMove, { passive: true });
    const anywhere = ["pointerdown", "keydown", "wheel", "scroll", "touchstart"] as const;
    for (const ev of anywhere) window.addEventListener(ev, disturb, { passive: true });
    const onStart = () => {
      started.current = true;
      mountedAt.current = performance.now(); // ignore the click that started it
      settledAt.current = performance.now() + GRACE_MS;
      setHush(tx("Okay. Now leave it alone.", "Tamam. Şimdi ona dokunma."));
    };
    const onPause = () => { started.current = false; };
    window.addEventListener("doodad:start", onStart);
    window.addEventListener("doodad:pause", onPause);
    const onVis = () => setVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVis);

    const id = window.setInterval(() => {
      if (!started.current || document.visibilityState !== "visible") return;
      if (performance.now() < settledAt.current) return;
      setGrown((g) => g + 0.25);
      setStreak((s) => s + 0.25);
      setHush(null);
    }, 250);
    const persist = window.setInterval(() => save(grownRef.current), 2000);
    const onLeave = () => save(grownRef.current);
    window.addEventListener("pagehide", onLeave);

    return () => {
      area.removeEventListener("pointermove", onAreaMove);
      window.removeEventListener("doodad:start", onStart);
      window.removeEventListener("doodad:pause", onPause);
      for (const ev of anywhere) window.removeEventListener(ev, disturb);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pagehide", onLeave);
      window.clearInterval(id);
      window.clearInterval(persist);
      save(grownRef.current);
    };
  }, []);

  const stageIdx = stageIndex(grown);

  // celebrate each new stage, once
  useEffect(() => {
    if (stageIdx > lastStage.current) {
      lastStage.current = stageIdx;
      setNews(STAGE_NEWS()[stageIdx] ?? null);
      play(stageIdx === STAGES().length - 1 ? "chord" : "milestone");
      if (!counted.current) { counted.current = true; markPlayed("leave-it-alone"); }
      const t = window.setTimeout(() => setNews(null), 4000);
      return () => window.clearTimeout(t);
    }
  }, [stageIdx]);

  const [, stageName] = STAGES()[stageIdx];
  const next = STAGES()[stageIdx + 1];
  const progress = next ? (grown - STAGES()[stageIdx][0]) / (next[0] - STAGES()[stageIdx][0]) : 1;
  const calm = !hush && visible;
  const done = !next;

  const reset = (skipConfirm = false) => {
    if (!confirmReset && !skipConfirm) {
      setConfirmReset(true);
      window.setTimeout(() => setConfirmReset(false), 3000);
      return;
    }
    setGrown(0);
    save(0);
    lastStage.current = 0;
    setConfirmReset(false);
    setHush(tx("Fresh soil. Start again.", "Taze toprak. Yeniden başla."));
  };

  let status: string;
  if (!visible) status = tx("Paused. It only grows while you keep it company.", "Durakladı. Sadece ona eşlik ederken büyür.");
  else if (done && !hush) status = tx("Fully grown. Nothing to do now but look at it.", "Tamamen büyüdü. Artık sadece ona bakmak kaldı.");
  else if (news && !hush) status = news;
  else status = hush ?? tx("Growing. Keep still.", "Büyüyor. Kıpırdama.");

  return (
    <div className="lia">
      <div className="lia-layout">
        <div ref={scene} className={`lia-scene ${calm ? "is-calm" : "is-disturbed"} ${news ? "is-news" : ""}`}>
          <div className="lia-light" aria-hidden />
          <div className="lia-motes" aria-hidden><i /><i /><i /><i /><i /></div>
          <div key={shiver} className={shiver ? "lia-shiver" : ""}>
            <Plant g={grown} />
          </div>
          <span className="lia-zone mono" aria-hidden>{tx("its space", "onun alanı")}</span>
        </div>

        <div className="lia-meta">
          <p className={`lia-status ${calm ? "is-calm" : ""}`} aria-live="polite">
            <i className="lia-pulse" aria-hidden />
            {status}
          </p>
          <div className="lia-stage-name">
            <span className="mono">{tx(`Stage ${stageIdx + 1} of ${STAGES().length}`, `Aşama ${stageIdx + 1} / ${STAGES().length}`)}</span>
            <strong key={stageName}>{stageName}</strong>
          </div>
          <ol className="lia-track" aria-label={tx(`Stage ${stageIdx + 1} of ${STAGES().length}`, `Aşama ${stageIdx + 1} / ${STAGES().length}`)}>
            {STAGES().map(([, name], k) => (
              <li key={name} className={k < stageIdx || done ? "is-done" : k === stageIdx ? "is-now" : ""} title={name}>
                {k === stageIdx && !done && <i style={{ transform: `scaleX(${progress})` }} />}
              </li>
            ))}
          </ol>
          <p className="lia-next mono">
            {next ? tx(`${next[1]} in ${clock(Math.max(0, next[0] - grown))} of stillness`, `${clock(Math.max(0, next[0] - grown))} hareketsizlik sonra: ${next[1].toLocaleLowerCase("tr")}`) : tx("Nothing left to grow.", "Büyüyecek bir şey kalmadı.")}
          </p>
          <dl className="lia-stats mono">
            <div><dt>{tx("Still for", "Hareketsiz")}</dt><dd>{clock(streak)}</dd></div>
            <div><dt>{tx("All-time stillness", "Toplam hareketsizlik")}</dt><dd>{clock(grown)}</dd></div>
            <div><dt>{tx("Disturbed", "Rahatsız edildi")}</dt><dd>{touches}×</dd></div>
          </dl>
          <p className="lia-rules">
            {tx(
              <><strong>What disturbs it:</strong> moving your pointer over its space, clicking, typing or scrolling. Moving your mouse elsewhere is fine. It only grows while this tab is visible, and it remembers its progress.</>,
              <><strong>Onu rahatsız eden şeyler:</strong> imleci onun alanında gezdirmek, tıklamak, yazmak ya da kaydırmak. Fareyi başka yerde oynatabilirsin. Sadece bu sekme açıkken büyür ve ilerlemesini hatırlar.</>,
            )}
          </p>
          {!done && (
            <button type="button" className={`button button-ghost button-sm ${confirmReset ? "is-danger" : ""}`} onClick={() => reset()}>
              {confirmReset ? tx("Click again to uproot it", "Sökmek için tekrar tıkla") : tx("Start over", "Baştan başla")}
            </button>
          )}
        </div>
      </div>

      {done && (
        <Result
          slug="leave-it-alone"
          eyebrow={tx("Stage 7 of 7", "Aşama 7 / 7")}
          title={tx("In full bloom.", "Tam çiçekte.")}
          stat={{ value: clock(grown), label: tx("of stillness", "hareketsizlik") }}
          onReplay={() => reset(true)}
          replayLabel={tx("Plant a new seed", "Yeni tohum ek")}
          share={tx(`Doodad · Leave It Alone: I grew a plant to full bloom with ${clock(grown)} of doing absolutely nothing.`, `Doodad · Dokunma: ${clock(grown)} boyunca kesinlikle hiçbir şey yapmayarak bir bitkiyi tam çiçeğe getirdim.`)}
        >
          <p className="lede">{tx("Twelve minutes of not touching anything, and this is what grew. It'll stay like this until you plant a new seed.", "On iki dakika hiçbir şeye dokunmadın ve bu büyüdü. Yeni bir tohum ekene kadar böyle kalacak.")}</p>
        </Result>
      )}
    </div>
  );
}
