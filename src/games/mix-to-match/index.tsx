import { useMemo, useState } from "react";
import Result from "../../components/Result";
import { tx } from "../../lib/i18n";
import { markPlayed } from "../../lib/progress";
import { nudge, sparkle } from "../../lib/celebrate";
import { play } from "../../lib/sound";
import { gameArt, readBest, saveBest } from "../_kit";

export const BEST_KEY = "mix-to-match:best";
const CARDS = 5;
const MAX_DROPS = 12;

type Paint = { id: string; hex: string; en: string; tr: string };
const PAINTS: Paint[] = [
  { id: "r", hex: "#d9342b", en: "Red", tr: "Kırmızı" },
  { id: "y", hex: "#f2c230", en: "Yellow", tr: "Sarı" },
  { id: "b", hex: "#2f5fd0", en: "Blue", tr: "Mavi" },
  { id: "w", hex: "#ffffff", en: "White", tr: "Beyaz" },
  { id: "k", hex: "#1c1c1c", en: "Black", tr: "Siyah" },
];

const toLin = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const toSrgb = (c: number) => Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055));
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** Paint-like mixing: a weighted geometric mean of each paint's reflectance. */
function mixColor(drops: Record<string, number>): number[] | null {
  const total = Object.values(drops).reduce((a, b) => a + b, 0);
  if (!total) return null;
  const out = [0, 0, 0];
  for (const p of PAINTS) {
    const n = drops[p.id] ?? 0;
    if (!n) continue;
    rgb(p.hex).forEach((c, k) => { out[k] += (n / total) * Math.log(Math.max(0.004, toLin(c))); });
  }
  return out.map((v) => toSrgb(Math.exp(v)));
}

/** Perceptual difference (CIE76 in Lab), turned into a 0–100 match score. */
function match(a: number[], b: number[]) {
  const lab = (c: number[]) => {
    const [r, g, bl] = c.map(toLin);
    const x = (0.4124 * r + 0.3576 * g + 0.1805 * bl) / 0.95047, y = 0.2126 * r + 0.7152 * g + 0.0722 * bl, z = (0.0193 * r + 0.1192 * g + 0.9505 * bl) / 1.08883;
    const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
  };
  const [l1, a1, b1] = lab(a), [l2, a2, b2] = lab(b);
  const d = Math.hypot(l1 - l2, a1 - a2, b1 - b2);
  return Math.max(0, Math.round(100 - d * 2.2));
}

function makeTarget(): { drops: Record<string, number>; color: number[] } {
  for (;;) {
    const drops: Record<string, number> = {};
    const kinds = 2 + Math.floor(Math.random() * 2);
    const pool = [...PAINTS].sort(() => Math.random() - 0.5).slice(0, kinds);
    for (const p of pool) drops[p.id] = 1 + Math.floor(Math.random() * (p.id === "k" ? 1 : 3));
    const color = mixColor(drops)!;
    if (color.reduce((a, b) => a + b, 0) > 120) return { drops, color };
  }
}

const css = (c: number[] | null) => (c ? `rgb(${c.join(",")})` : "transparent");

export default function MixToMatch() {
  const [card, setCard] = useState(0);
  const [target, setTarget] = useState(makeTarget);
  const [drops, setDrops] = useState<Record<string, number>>({});
  const [history, setHistory] = useState<string[]>([]);
  const [scores, setScores] = useState<number[]>([]);
  const [shown, setShown] = useState<number | null>(null);
  const [end, setEnd] = useState<{ avg: number; nb: boolean } | null>(null);
  const mine = useMemo(() => mixColor(drops), [drops]);
  const used = Object.values(drops).reduce((a, b) => a + b, 0);

  const add = (id: string) => {
    if (used >= MAX_DROPS || shown !== null) return;
    setDrops({ ...drops, [id]: (drops[id] ?? 0) + 1 });
    setHistory([...history, id]);
    play("tick");
  };
  const undo = () => {
    const last = history[history.length - 1];
    if (!last || shown !== null) return;
    setDrops({ ...drops, [last]: drops[last] - 1 });
    setHistory(history.slice(0, -1));
  };
  const done = () => {
    if (!mine || shown !== null) return;
    // a small bonus for doing it in few drops
    const sc = Math.min(100, match(mine, target.color) + Math.max(0, 6 - used));
    setShown(sc);
    window.setTimeout(() => (sc >= 85 ? sparkle : nudge)(document.querySelector(".mix-card:nth-child(2)")), 30);
    play(sc >= 90 ? "success" : "blip");
    window.setTimeout(() => {
      const all = [...scores, sc];
      setScores(all);
      setShown(null);
      if (card + 1 >= CARDS) {
        const avg = Math.round(all.reduce((a, b) => a + b, 0) / all.length);
        const nb = saveBest(BEST_KEY, avg);
        markPlayed("mix-to-match");
        play(nb ? "chord" : "reveal");
        setEnd({ avg, nb });
        return;
      }
      setCard(card + 1); setTarget(makeTarget()); setDrops({}); setHistory([]);
    }, 1400);
  };

  if (end) {
    return (
      <Result
        slug="mix-to-match"
        eyebrow={end.nb ? tx("Five cards · new best", "Beş kart · yeni rekor") : tx("Five cards", "Beş kart")}
        title={end.avg >= 90 ? tx("A painter's eye.", "Ressam gözü.") : end.avg >= 75 ? tx("Close matches.", "Yakın eşleşmeler.") : tx("Colourful attempts.", "Renkli denemeler.")}
        stat={{ value: `${end.avg}%`, label: tx("average match", "ortalama eşleşme") }}
        onReplay={() => { setEnd(null); setCard(0); setScores([]); setTarget(makeTarget()); setDrops({}); setHistory([]); }}
        share={tx(`Doodad · Mix to Match: ${end.avg}% average match.`, `Doodad · Rengi Tuttur: ortalama %${end.avg} eşleşme.`)}
      >
        <p className="lede">{tx(`Your best is ${readBest(BEST_KEY)}%. Fewer drops earn a small bonus.`, `Rekorun %${readBest(BEST_KEY)}. Daha az damla küçük bir bonus kazandırır.`)}</p>
      </Result>
    );
  }

  return (
    <div className="kit mix">
      <div className="kit-hud mono"><span>{tx("Card", "Kart")} <b>{card + 1}</b> / {CARDS}</span><span>{tx(`Drops ${used}/${MAX_DROPS}`, `Damla ${used}/${MAX_DROPS}`)}</span></div>
      <div className="mix-cards">
        <figure className="mix-card"><div className="mix-swatch" style={{ background: css(target.color) }} /><figcaption className="mono">{tx("Target", "Hedef")}</figcaption></figure>
        <figure className={`mix-card ${shown !== null ? "is-judged" : ""}`}>
          <div className="mix-swatch" style={{ background: css(mine) }}>{!mine && <span className="mono">{tx("Add paint", "Boya ekle")}</span>}</div>
          <figcaption className="mono">{shown !== null ? tx(`${shown}% match`, `%${shown} eşleşme`) : tx("Yours", "Seninki")}</figcaption>
        </figure>
      </div>
      <div className="mix-pots" role="group" aria-label={tx("Paints", "Boyalar")}>
        {PAINTS.map((p) => (
          <button key={p.id} type="button" className="mix-pot" onClick={() => add(p.id)} disabled={used >= MAX_DROPS || shown !== null} aria-label={tx(`Add a drop of ${p.en.toLowerCase()}`, `Bir damla ${p.tr.toLocaleLowerCase("tr")} ekle`)}>
            <span className="mix-jar"><img className="ink" src={gameArt("potjar")} alt="" draggable={false} /><i style={{ background: p.hex }} /></span>
            <span className="mono">{tx(p.en, p.tr)}</span>
            {drops[p.id] ? <b className="mono">×{drops[p.id]}</b> : null}
          </button>
        ))}
      </div>
      <div className="kit-row">
        <button type="button" className="button button-ghost" onClick={() => { if (shown !== null) return; setDrops({}); setHistory([]); play("tick"); }} disabled={!history.length || shown !== null}>{tx("Clear all", "Hepsini temizle")}</button>
        <button type="button" className="button button-ghost" onClick={undo} disabled={!history.length || shown !== null}>{tx("Undo", "Geri al")}</button>
        <button type="button" className="button" onClick={done} disabled={!mine || shown !== null}>{tx("That's it", "Tamam")} <span className="arrow" aria-hidden>→</span></button>
      </div>
      <p className="kit-note game-note mono">{tx("Every target is mixed from these five paints. Fewer drops earn a small bonus.", "Her hedef bu beş boyadan karıştırıldı. Daha az damla küçük bir bonus kazandırır.")}</p>
    </div>
  );
}
