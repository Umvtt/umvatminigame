import { Link } from "react-router-dom";
import type { Game } from "../games/types";
import { useReveal } from "../hooks/useReveal";
import { numberOf, vars } from "../util";
import Art from "./Art";
import type { Hovered } from "./Preview";

/** One entry in the list. Playable games link to their page; unfinished ones are listed but inert. */
export default function GameRow({ game, order, played, onHover }: { game: Game; order: number; played: boolean; onHover: (h: Hovered) => void }) {
  const playable = Boolean(game.component);
  const ref = useReveal<HTMLLIElement>();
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
          record ? <span className="row-record">{record}</span> : played ? <span>Played</span> : <span className="pill-new">New</span>
        ) : (
          <><i className="dot" aria-hidden />Not done yet</>
        )}
      </span>
      {playable ? (
        <span className="row-go" aria-hidden>Play <span className="arrow">→</span></span>
      ) : (
        <span className="row-go is-soon" aria-hidden>Not yet</span>
      )}
      <span className="row-thumb" aria-hidden><Art name={game.art} /></span>
    </>
  );
  return (
    <li
      ref={ref}
      className={`row reveal accent-${game.accent}`}
      style={vars({ "--delay": `${0.08 + Math.min(order, 8) * 0.06}s` })}
      onMouseEnter={(e) => onHover({ game, row: e.currentTarget })}
      onFocus={(e) => onHover({ game, row: e.currentTarget })}
    >
      {playable ? (
        <Link to={`/play/${game.slug}`} viewTransition className="row-link" aria-label={`${game.title}. ${game.description}${record ? ` Your record: ${record}.` : ""}`}>
          {body}
        </Link>
      ) : (
        <div className="row-link is-soon" aria-label={`${game.title}, not done yet. ${game.description}`}>{body}</div>
      )}
    </li>
  );
}
