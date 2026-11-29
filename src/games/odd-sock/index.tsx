import { useEffect, useMemo, useState } from "react";
import Result from "../../components/Result";
import { formatSeconds } from "../../lib/format";
import { tx } from "../../lib/i18n";
import { markPlayed } from "../../lib/progress";
import { sparkle } from "../../lib/celebrate";
import { play } from "../../lib/sound";
import { readBest, saveBest, useOnStart } from "../_kit";

export const BEST_KEY = "odd-sock:best";
const LEVELS = [5, 8, 11]; // pairs per basket
const PENALTY = 3;

const COLORS = ["#d9534f", "#3a86d6", "#2a9d8f", "#f2c230", "#9b85f0", "#8d949e"];
const PATTERNS = ["plain", "stripes", "dots", "heel"] as const;
type Kind = { color: number; pattern: (typeof PATTERNS)[number]; cuff: number };
type Sock = { id: number; kind: Kind; flip: boolean; gone: boolean };
const same = (a: Kind, b: Kind) => a.color === b.color && a.pattern === b.pattern && a.cuff === b.cuff;

function makeBasket(pairs: number): Sock[] {
  const kinds: Kind[] = [];
  while (kinds.length < pairs + 1) {
    const k: Kind = { color: Math.floor(Math.random() * COLORS.length), pattern: PATTERNS[Math.floor(Math.random() * PATTERNS.length)], cuff: Math.floor(Math.random() * COLORS.length) };
    if (!kinds.some((o) => same(o, k))) kinds.push(k);
  }
  // the odd one differs from one of the pairs by a single detail, to make it tricky
  const twin = kinds[0], odd = kinds[pairs];
  Object.assign(odd, { ...twin, cuff: (twin.cuff + 1 + Math.floor(Math.random() * (COLORS.length - 1))) % COLORS.length });
  if (kinds.slice(0, pairs).some((o) => same(o, odd))) odd.pattern = PATTERNS[(PATTERNS.indexOf(twin.pattern) + 1) % PATTERNS.length];
  const socks: Sock[] = [];
  let id = 0;
  kinds.slice(0, pairs).forEach((k) => { socks.push({ id: id++, kind: k, flip: Math.random() < 0.5, gone: false }); socks.push({ id: id++, kind: k, flip: Math.random() < 0.5, gone: false }); });
  socks.push({ id: id++, kind: odd, flip: Math.random() < 0.5, gone: false });
  return socks.sort(() => Math.random() - 0.5);
}

function SockArt({ k }: { k: Kind }) {
  const c = COLORS[k.color], cuff = COLORS[k.cuff];
  return (
    <svg viewBox="0 0 60 80" aria-hidden className="sock-svg">
      <defs><clipPath id={`s-${k.color}-${k.pattern}-${k.cuff}`}><path d="M18 4 H40 V44 Q40 52 48 56 L54 60 Q60 66 54 72 Q48 78 38 74 L20 66 Q12 62 14 52 Z" /></clipPath></defs>
      <path d="M18 4 H40 V44 Q40 52 48 56 L54 60 Q60 66 54 72 Q48 78 38 74 L20 66 Q12 62 14 52 Z" fill={c} />
      <g clipPath={`url(#s-${k.color}-${k.pattern}-${k.cuff})`}>
        {k.pattern === "stripes" && [20, 30, 40].map((y) => <rect key={y} x="0" y={y} width="60" height="4" fill="#fff" opacity="0.85" />)}
        {k.pattern === "dots" && [[24, 22], [33, 30], [24, 38], [33, 46], [40, 60], [28, 58]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.6" fill="#fff" opacity="0.9" />)}
        {k.pattern === "heel" && <path d="M38 56 Q48 52 56 62 L56 80 L30 80 Z" fill="#fff" opacity="0.85" />}
        <rect x="0" y="0" width="60" height="12" fill={cuff} />
      </g>
      <path d="M18 4 H40 V44 Q40 52 48 56 L54 60 Q60 66 54 72 Q48 78 38 74 L20 66 Q12 62 14 52 Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M18 12 H40" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function Basket({ level, onDone }: { level: number; onDone: (penalties: number) => void }) {
  const [socks, setSocks] = useState(() => makeBasket(LEVELS[level]));
  const [sel, setSel] = useState<number | null>(null);
  const [wrong, setWrong] = useState<number[]>([]);
  const [pen, setPen] = useState(0);
  const left = socks.filter((s) => !s.gone);

  const tap = (i: number) => {
    const s = socks[i];
    if (s.gone) return;
    if (sel === null) { setSel(i); play("tick"); return; }
    if (sel === i) { setSel(null); return; }
    if (same(socks[sel].kind, s.kind)) {
      const next = socks.map((x, k) => (k === i || k === sel ? { ...x, gone: true } : x));
      setSocks(next); setSel(null); play("success");
      sparkle(document.querySelectorAll(".sock")[i]);
      if (next.filter((x) => !x.gone).length === 1) window.setTimeout(() => onDone(pen), 700);
    } else {
      setWrong([sel, i]); setSel(null); setPen(pen + PENALTY); play("thud");
      window.setTimeout(() => setWrong([]), 450);
    }
  };

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Basket", "Sepet")} <b>{level + 1}</b> / {LEVELS.length}</span><span>{tx(`${left.length} socks left`, `${left.length} çorap kaldı`)}{pen ? ` · +${pen}${tx("s", " sn")}` : ""}</span></div>
      <div className="sock-grid" role="group" aria-label={tx("Socks", "Çoraplar")}>
        {socks.map((s, i) => (
          <button key={s.id} type="button" className={`sock ${s.gone ? "is-gone" : ""} ${sel === i ? "is-sel" : ""} ${wrong.includes(i) ? "is-wrong" : ""} ${left.length === 1 && !s.gone ? "is-odd" : ""}`} style={{ transform: s.flip ? "scaleX(-1)" : undefined }} onClick={() => tap(i)} disabled={s.gone} aria-label={tx(`Sock ${i + 1}`, `Çorap ${i + 1}`)}>
            <SockArt k={s.kind} />
          </button>
        ))}
      </div>
      <p className="kit-note game-note mono">{tx(`Tap two matching socks to pair them. A wrong pair costs ${PENALTY} seconds. The one left over is the odd sock.`, `Eşleşen iki çoraba dokun. Yanlış eşleştirme ${PENALTY} saniye ekler. Sonda kalan tek çoraptır.`)}</p>
    </div>
  );
}

export default function OddSock() {
  const [level, setLevel] = useState(0);
  const [start, setStart] = useState(() => performance.now());
  const [pen, setPen] = useState(0);
  useOnStart(() => setStart(performance.now()));
  const [round, setRound] = useState(0);
  const [end, setEnd] = useState<{ time: number; pen: number; nb: boolean } | null>(null);
  const key = useMemo(() => `${level}-${round}`, [level, round]);
  useEffect(() => { if (level === 0) setStart(performance.now()); }, [round, level]);
  if (end) {
    return (
      <Result
        slug="odd-sock"
        eyebrow={end.nb ? tx("Three baskets · new best", "Üç sepet · yeni rekor") : tx("Three baskets", "Üç sepet")}
        title={end.time < 60 ? tx("Laundry champion.", "Çamaşır şampiyonu.") : tx("All sorted.", "Hepsi ayrıldı.")}
        stat={{ value: formatSeconds(end.time), label: end.pen ? tx(`incl. ${end.pen}s penalties`, `${end.pen} sn ceza dahil`) : tx("total time", "toplam süre") }}
        onReplay={() => { setEnd(null); setLevel(0); setPen(0); setRound(round + 1); }}
        share={tx(`Doodad · Odd Sock: three baskets sorted in ${formatSeconds(end.time)}.`, `Doodad · Tek Çorap: üç sepet ${formatSeconds(end.time)} içinde ayrıldı.`)}
      >
        <p className="lede">{tx(`Your best is ${formatSeconds(readBest(BEST_KEY) ?? end.time)}. The odd sock always differs from one pair by a single detail.`, `Rekorun ${formatSeconds(readBest(BEST_KEY) ?? end.time)}. Tek çorap her zaman bir çiftten tek bir ayrıntıyla ayrılır.`)}</p>
      </Result>
    );
  }
  return (
    <Basket
      key={key}
      level={level}
      onDone={(p) => {
        const all = pen + p;
        setPen(all);
        if (level + 1 < LEVELS.length) { setLevel(level + 1); return; }
        const time = (performance.now() - start) / 1000 + all;
        const nb = saveBest(BEST_KEY, +time.toFixed(1), false);
        markPlayed("odd-sock");
        play(nb ? "chord" : "reveal");
        setEnd({ time, pen: all, nb });
      }}
    />
  );
}
