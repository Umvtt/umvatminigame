import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import type { Game } from "../games/types";
import { usePlayed } from "../lib/progress";
import { play } from "../lib/sound";
import { numberOf } from "../util";
import Art from "./Art";
import Mark from "./Mark";
import SoundToggle from "./SoundToggle";
import SurpriseButton from "./SurpriseButton";
import { tx } from "../lib/i18n";
import LangToggle from "./LangToggle";

/**
 * The arcade: a game gets the whole screen. A slim bar on top, the game filling the rest,
 * and a title screen (what it is, how to play, your record, Start) every time you walk in.
 */
export default function GameFrame({ game, children }: { game: Game; children?: ReactNode }) {
  const playable = Boolean(game.component);
  const played = usePlayed();
  const [intro, setIntro] = useState(true);
  // after Start: "Get ready" → 3 → 2 → 1 → "Go!" (count 0) → play (null)
  const [count, setCount] = useState<number | null>(null);
  const timers = useRef<number[]>([]);
  // a game can put a short note on the countdown card (e.g. "Your target: 8 seconds")
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    const on = (e: Event) => setNote((e as CustomEvent<string | null>).detail);
    window.addEventListener("doodad:note", on);
    return () => window.removeEventListener("doodad:note", on);
  }, []);
  const live = !intro && count === null;
  const [, refresh] = useState(0);
  const area = useRef<HTMLDivElement>(null);
  const record = game.record?.() ?? null;

  // games save as they go: refresh the record shown in the bar now and then
  useEffect(() => {
    const id = window.setInterval(() => refresh((n) => n + 1), 4000);
    return () => window.clearInterval(id);
  }, []);

  // tell the game when play really begins: only after the countdown says "Go!"
  useEffect(() => {
    document.documentElement.dataset.playing = live ? "1" : "0";
    window.dispatchEvent(new Event(live ? "doodad:start" : "doodad:pause"));
    if (live) {
      // hand keyboard focus to the game's first control
      requestAnimationFrame(() => area.current?.querySelector<HTMLElement>("button:not([disabled]), input, [href]")?.focus({ preventScroll: true }));
    }
  }, [live]);
  useEffect(() => () => { delete document.documentElement.dataset.playing; timers.current.forEach((t) => window.clearTimeout(t)); }, []);

  const start = () => {
    setIntro(false);
    setCount(3);
    play("tap");
    timers.current.forEach((t) => window.clearTimeout(t));
    const step = 650;
    timers.current = [
      window.setTimeout(() => { setCount(2); play("tick"); }, step),
      window.setTimeout(() => { setCount(1); play("tick"); }, step * 2),
      window.setTimeout(() => { setCount(0); play("blip"); }, step * 3),
      window.setTimeout(() => setCount(null), step * 3 + 450),
    ];
  };
  const reopen = () => { timers.current.forEach((t) => window.clearTimeout(t)); setCount(null); setIntro(true); };

  const meta = `No. ${numberOf(game)} · ${(game.tags ?? []).join(", ")}${game.length ? ` · ${game.length}` : ""}`;

  return (
    <div className={`arcade accent-${game.accent}`}>
      <header className="arcade-bar">
        <Link to="/" viewTransition className="arcade-back" aria-label={tx("Back to all games", "Tüm oyunlara dön")}>
          <span className="arrow back-arrow" aria-hidden>←</span>
          <Mark size={18} />
          <span className="hide-sm">Doodad</span>
        </Link>
        <div className="arcade-name">
          <span className="mono arcade-no">No. {numberOf(game)}</span>
          <span className="arcade-title">{game.title}</span>
        </div>
        <div className="arcade-tools">
          {record && <span className="arcade-record mono hide-sm" title={tx("Your record", "Rekorun")}>{record}</span>}
          {playable && (
            <button type="button" className="icon-btn" onClick={reopen} aria-label={tx("How to play", "Nasıl oynanır")} title={tx("How to play", "Nasıl oynanır")}>?</button>
          )}
          <LangToggle compact />
          <SoundToggle compact />
        </div>
      </header>

      <section className="arcade-stage" aria-label={game.title}>
        <div className="arcade-play" ref={area} inert={!live}>
          {children}
        </div>

        {count !== null && (
          <div className="countdown" role="status" aria-live="assertive">
            <div className="countdown-card">
              <p className="mono countdown-eyebrow">{count > 0 ? tx("Get ready", "Hazır ol") : ""}</p>
              {note && <p className="countdown-note">{note}</p>}
              <strong key={count} className="countdown-num">{count > 0 ? count : tx("Go!", "Başla!")}</strong>
              {game.howTo && (
                <ol className="countdown-steps">
                  {game.howTo.map((s, i) => <li key={i}><span className="mono">{i + 1}</span>{s}</li>)}
                </ol>
              )}
            </div>
          </div>
        )}

        {intro && (
          <div className="title-card" role="dialog" aria-modal="false" aria-labelledby="title-card-h">
            <div className="title-card-inner">
              <div className="title-card-art" aria-hidden><Art name={game.art} eager /></div>
              <div className="title-card-text">
                <p className="eyebrow mono">{meta}</p>
                <h1 id="title-card-h" className="title-card-title">{game.title}</h1>
                <p className="lede">{game.description}</p>
                {playable && game.howTo && (
                  <ol className="title-card-steps">
                    {game.howTo.map((s, i) => <li key={i}><span className="mono">{i + 1}</span>{s}</li>)}
                  </ol>
                )}
                {playable ? (
                  <>
                    <div className="actions">
                      <button type="button" className="button button-lg title-start" onClick={start} autoFocus>
                        {played[game.slug] ? tx("Play", "Oyna") : tx("Start", "Başla")} <span className="arrow" aria-hidden>→</span>
                      </button>
                      <Link to="/" viewTransition className="button button-ghost button-lg">{tx("All games", "Tüm oyunlar")}</Link>
                    </div>
                    <p className="title-card-record mono">
                      {record ? <>{tx("Your record", "Rekorun")} <strong>{record}</strong></> : played[game.slug] ? tx("Played before", "Daha önce oynadın") : tx("First time. Good luck.", "İlk kez. Bol şans.")}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="title-card-soon mono">{tx("Not done yet. It'll show up with the others when it's playable.", "Henüz hazır değil. Oynanabilir olunca diğerlerinin yanına gelecek.")}</p>
                    <div className="actions">
                      <SurpriseButton className="button button-lg" />
                      <Link to="/" viewTransition className="button button-ghost button-lg">{tx("All games", "Tüm oyunlar")}</Link>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
