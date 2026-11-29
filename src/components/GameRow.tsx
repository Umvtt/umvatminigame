import { Link } from "react-router-dom";
import type { Game } from "../games/types";
import { numberOf } from "../util";
import Art from "./Art";
import type { Hovered } from "./Preview";
import { tx } from "../lib/i18n";

/** One entry in the list. Playable games link to their page; unfinished ones are listed but inert. */
export default function GameRow({ game, played, onHover }: { game: Game; order?: number; played: boolean; onHover: (h: Hovered) => void }) {
  const playable = Boolean(game.component);
  const record = playable ? game.record?.() : null;
  const body = (
    <>
      <span className="row-no mono">{numberOf(game)}</span>
      <span className="row-main">
        <span className="row-title" style={{ viewTransitionName: `title-${game.slug}` }}>{game.title}</span>
        <span className="row-desc">{game.description}</span>
      </span>
      <span className="row-tag mono">
        <span>{(game.tags ?? []).join(", ")}</span>
        {game.length && playable && <span className="row-length">{game.length}</span>}
      </span>
      <span className="row-status mono">
        {playable ? (
          record ? <span className="row-record">{record}</span> : played ? <span>{tx("Played", "Oynandı")}</span> : <span className="pill-new">{tx("New", "Yeni")}</span>
        ) : (
          <><i className="dot" aria-hidden />{tx("Coming soon", "Yakında")}</>
        )}
      </span>
      {playable ? (
        <span className="row-go" aria-hidden>{tx("Play", "Oyna")} <span className="arrow">→</span></span>
      ) : (
        <span className="row-go is-soon" aria-hidden>{tx("Not yet", "Henüz değil")}</span>
      )}
      <span className="row-thumb" aria-hidden><Art name={game.art} /></span>
    </>
  );
  return (
    <li
      className={`row accent-${game.accent}`}
      onMouseEnter={(e) => onHover({ game, row: e.currentTarget })}
      onFocus={(e) => onHover({ game, row: e.currentTarget })}
    >
      {playable ? (
        <Link to={`/play/${game.slug}`} viewTransition className="row-link" aria-label={`${game.title}. ${game.description}${record ? ` ${tx("Your record", "Rekorun")}: ${record}.` : ""}`}>
          {body}
        </Link>
      ) : (
        <div className="row-link is-soon" aria-label={`${game.title}, ${tx("coming soon", "yakında")}. ${game.description}`}>{body}</div>
      )}
    </li>
  );
}
