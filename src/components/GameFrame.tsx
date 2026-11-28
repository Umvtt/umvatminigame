import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import type { Game } from "../games/types";
import { usePlayed } from "../lib/progress";
import { numberOf, suggestNext, vars } from "../util";
import Art from "./Art";
import SurpriseButton from "./SurpriseButton";

/** Shared page for every game: what it is, how to play, your record, the stage, and what's next. */
export default function GameFrame({ game, children }: { game: Game; children: ReactNode }) {
  const played = usePlayed();
  const [, refresh] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => refresh((n) => n + 1), 4000);
    return () => window.clearInterval(id);
  }, []);
  const record = game.record?.();
  // on phones the instructions fold away so the game itself is on screen
  const [wide] = useState(() => window.matchMedia("(min-width: 1001px)").matches);
  const next = suggestNext(game.slug, played);
  const playable = Boolean(game.component);

  return (
    <div className={`game-page accent-${game.accent}`}>
      <nav className="game-nav" aria-label="Game navigation">
        <Link to="/" className="button button-ghost button-sm back"><span className="arrow back-arrow" aria-hidden>←</span> All games</Link>
        {playable && <SurpriseButton exclude={game.slug} className="button button-ghost button-sm" />}
      </nav>

      <header className="game-head">
        <div className="game-intro">
          <p className="eyebrow mono fade-in" style={vars({ "--delay": "0.02s" })}>
            <span className="game-no">No. {numberOf(game)}</span> · {(game.tags ?? []).join(", ")}{game.length ? ` · ${game.length}` : ""}
          </p>
          <h1 className="game-title">
            <span className="line" style={vars({ "--i": 0 })}><span>{game.title}</span></span>
          </h1>
          <p className="lede fade-in" style={vars({ "--delay": "0.2s" })}>{game.description}</p>
        </div>
        {game.howTo && (
          <details className="howto fade-in" style={vars({ "--delay": "0.28s" })} open={wide}>
            <summary className="eyebrow mono">How to play <span className="howto-chev" aria-hidden>+</span></summary>
            <ol>
              {game.howTo.map((step, i) => <li key={i}><span className="mono">{i + 1}</span>{step}</li>)}
            </ol>
            <p className="howto-record mono">
              {record ? <>Your record <strong>{record}</strong></> : played[game.slug] ? "Played before" : "You haven't played this yet"}
            </p>
          </details>
        )}
      </header>

      <div className="stage fade-in" style={vars({ "--delay": "0.32s" })}>{children}</div>

      {next && playable && (
        <Link to={`/play/${next.slug}`} className={`up-next accent-${next.accent}`}>
          <span className="up-next-art" aria-hidden><Art name={next.art} /></span>
          <span className="up-next-text">
            <span className="eyebrow mono">Up next</span>
            <span className="up-next-title">{next.title}</span>
            <span className="up-next-desc">{next.description}</span>
          </span>
          <span className="arrow" aria-hidden>→</span>
        </Link>
      )}
    </div>
  );
}
