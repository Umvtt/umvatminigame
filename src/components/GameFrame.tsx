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

const vtName = (slug: string) => ({ viewTransitionName: `title-${slug}` });

/**
 * The arcade: a game gets the whole screen. A slim bar on top, the game filling the rest,
 * and a title screen (what it is, how to play, your record, Start) every time you walk in.
 */
export default function GameFrame({ game, children }: { game: Game; children?: ReactNode }) {
  const playable = Boolean(game.component);
  const played = usePlayed();
  const [intro, setIntro] = useState(true);
  const [, refresh] = useState(0);
  const area = useRef<HTMLDivElement>(null);
  const record = game.record?.() ?? null;

  // games save as they go: refresh the record shown in the bar now and then
  useEffect(() => {
    const id = window.setInterval(() => refresh((n) => n + 1), 4000);
    return () => window.clearInterval(id);
  }, []);

  // tell the game when play really begins (and when the title screen is back up)
  useEffect(() => {
    document.documentElement.dataset.playing = intro ? "0" : "1";
    window.dispatchEvent(new Event(intro ? "doodad:pause" : "doodad:start"));
  }, [intro]);
  useEffect(() => () => { delete document.documentElement.dataset.playing; }, []);

  const start = () => {
    setIntro(false);
    play("tap");
    // hand keyboard focus to the game's first control
    requestAnimationFrame(() => area.current?.querySelector<HTMLElement>("button:not([disabled]), input, [href]")?.focus({ preventScroll: true }));
  };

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
          <span className="arcade-title" style={intro ? undefined : vtName(game.slug)}>{game.title}</span>
        </div>
        <div className="arcade-tools">
          {record && <span className="arcade-record mono hide-sm" title={tx("Your record", "Rekorun")}>{record}</span>}
          {playable && (
            <button type="button" className="icon-btn" onClick={() => setIntro(true)} aria-label={tx("How to play", "Nasıl oynanır")} title={tx("How to play", "Nasıl oynanır")}>?</button>
          )}
          <LangToggle compact />
          <SoundToggle compact />
        </div>
      </header>

      <section className="arcade-stage" aria-label={game.title}>
        <div className="arcade-play" ref={area} inert={intro}>
          {children}
        </div>

        {intro && (
          <div className="title-card" role="dialog" aria-modal="false" aria-labelledby="title-card-h">
            <div className="title-card-inner">
              <div className="title-card-art" aria-hidden><Art name={game.art} eager /></div>
              <div className="title-card-text">
                <p className="eyebrow mono">{meta}</p>
                <h1 id="title-card-h" className="title-card-title" style={vtName(game.slug)}>{game.title}</h1>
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
