import { useState } from "react";
import Result from "../../components/Result";
import { tx } from "../../lib/i18n";
import { markPlayed } from "../../lib/progress";
import { nudge, sparkle } from "../../lib/celebrate";
import { play, playNote } from "../../lib/sound";
import { readBest, saveBest } from "../_kit";

export const BEST_KEY = "low-to-high:best";
const LETTERS = "ABCDEFGH";

type Card = { id: number; freq: number };

/** Round r: more tones, closer together. */
function makeRound(r: number): Card[] {
  const n = Math.min(8, 3 + Math.floor(r / 2) + (r > 0 ? 1 : 0));
  const step = Math.max(1, 4 - Math.floor(r / 2)); // semitones between neighbours
  const base = 220 * 2 ** (Math.floor(Math.random() * 6) / 12);
  const freqs = Array.from({ length: n }, (_, i) => base * 2 ** ((i * step + (Math.random() < 0.3 ? 0.5 : 0)) / 12));
  const cards = freqs.map((freq, id) => ({ id, freq }));
  // shuffle until it isn't already in order
  do cards.sort(() => Math.random() - 0.5); while (cards.every((c, i) => i === 0 || c.freq > cards[i - 1].freq));
  return cards;
}

export default function LowToHigh() {
  const [round, setRound] = useState(0);
  const [cards, setCards] = useState(() => makeRound(0));
  const [sel, setSel] = useState<number | null>(null);
  const [lives, setLives] = useState(3);
  const [listens, setListens] = useState(0);
  const [verdict, setVerdict] = useState<"right" | "wrong" | null>(null);
  const [end, setEnd] = useState<{ r: number; nb: boolean } | null>(null);

  const hear = (c: Card) => { playNote(c.freq, 0.55, 0.09, "sine"); setListens((n) => n + 1); };
  const pick = (i: number) => {
    if (verdict) return;
    hear(cards[i]);
    if (sel === null) { setSel(i); return; }
    if (sel === i) { setSel(null); return; }
    const next = [...cards];
    [next[sel], next[i]] = [next[i], next[sel]];
    setCards(next); setSel(null); play("tick");
  };
  const check = () => {
    const ok = cards.every((c, i) => i === 0 || c.freq > cards[i - 1].freq);
    setVerdict(ok ? "right" : "wrong");
    (ok ? sparkle : nudge)(document.querySelector(".lth-row"));
    play(ok ? "success" : "thud");
    // play them back in order, low to high, so you hear the answer
    [...cards].sort((a, b) => a.freq - b.freq).forEach((c, k) => window.setTimeout(() => playNote(c.freq, 0.3, 0.07, "sine"), 300 + k * 260));
    window.setTimeout(() => {
      setVerdict(null); setSel(null);
      if (ok) { setRound(round + 1); setCards(makeRound(round + 1)); return; }
      if (lives - 1 <= 0) {
        const nb = saveBest(BEST_KEY, round);
        markPlayed("low-to-high");
        play(nb ? "chord" : "reveal");
        setEnd({ r: round, nb });
        return;
      }
      setLives(lives - 1);
      setCards(makeRound(round));
    }, 600 + cards.length * 260 + 500);
  };

  if (end) {
    return (
      <Result
        slug="low-to-high"
        eyebrow={end.nb ? tx("Out of tries · new best", "Hak bitti · yeni rekor") : tx("Out of tries", "Hak bitti")}
        title={end.r >= 8 ? tx("Perfect pitch, nearly.", "Neredeyse mutlak kulak.") : end.r >= 4 ? tx("A sharp ear.", "Keskin bir kulak.") : tx("Tricky, isn't it?", "Zor, değil mi?")}
        stat={{ value: String(end.r), label: tx("rounds sorted", "tur sıralandı") }}
        onReplay={() => { setEnd(null); setRound(0); setLives(3); setListens(0); setCards(makeRound(0)); }}
        share={tx(`Doodad · Low to High: I sorted ${end.r} rounds of tones.`, `Doodad · Pesten Tize: ${end.r} tur ses sıraladım.`)}
      >
        <p className="lede">{tx(`Your best is ${readBest(BEST_KEY)}. You listened ${listens} times.`, `Rekorun ${readBest(BEST_KEY)}. ${listens} kez dinledin.`)}</p>
      </Result>
    );
  }

  return (
    <div className="kit lth">
      <div className="kit-hud mono"><span>{tx("Round", "Tur")} <b>{round + 1}</b> · {cards.length} {tx("tones", "ses")}</span><span>{"●".repeat(lives)}{"○".repeat(3 - lives)}</span></div>
      <div className="lth-row" role="group" aria-label={tx("Tones", "Sesler")}>
        {cards.map((c, i) => {
          const rank = [...cards].sort((a, b) => a.freq - b.freq).indexOf(c);
          return (
            <button key={c.id} type="button" className={`lth-card ${sel === i ? "is-sel" : ""} ${verdict ? "is-reveal" : ""}`} onClick={() => pick(i)} style={verdict ? { ["--h" as string]: `${20 + rank * (70 / cards.length)}%` } : undefined}>
              <span className="lth-wave" aria-hidden>{verdict ? <i /> : "♪"}</span>
              <span className="mono">{LETTERS[c.id]}</span>
            </button>
          );
        })}
      </div>
      <div className="kit-row">
        <button type="button" className="button" onClick={check} disabled={!!verdict}>{tx("Check the order", "Sırayı kontrol et")} <span className="arrow" aria-hidden>→</span></button>
      </div>
      <p className="kit-note game-note mono" aria-live="polite">
        {verdict === "right" ? tx("Correct. Here they are, low to high.", "Doğru. İşte pesten tize.") : verdict === "wrong" ? tx("Not quite. Listen to the right order.", "Tam değil. Doğru sırayı dinle.") : sel !== null ? tx("Now tap another card to swap them.", "Şimdi yer değiştirmek için başka bir karta dokun.") : tx("Tap a card to hear it. Tap two cards to swap them. Lowest goes on the left.", "Dinlemek için bir karta dokun. Yer değiştirmek için iki karta dokun. En pes sola.")}
      </p>
    </div>
  );
}
