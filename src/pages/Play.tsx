import { Suspense, lazy, useEffect, useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import Art from "../components/Art";
import GameFrame from "../components/GameFrame";
import { getGame } from "../games/registry";
import { SITE } from "../site";
import NotFound from "./NotFound";

function Loading() {
  return (
    <div className="loader" role="status">
      <span className="loader-dots" aria-hidden><i /><i /><i /></span>
      <span className="mono">Setting up</span>
    </div>
  );
}

export default function Play() {
  const { slug = "" } = useParams();
  const game = getGame(slug);
  const Component = useMemo(() => (game?.component ? lazy(game.component) : null), [game]);

  useEffect(() => {
    if (game) document.title = `${game.title} · ${SITE.name}`;
  }, [game]);

  if (!game) return <NotFound message="There's no game at this address." />;

  return (
    <GameFrame key={game.slug} game={game}>
      {Component ? (
        <Suspense fallback={<Loading />}>
          <Component />
        </Suspense>
      ) : (
        <div className="soon">
          <div className="soon-art"><Art name={game.art} /></div>
          <div>
            <p className="eyebrow mono">Not done yet</p>
            <p className="lede">This one is still being made. It'll show up with the others when it's playable.</p>
            <Link to="/" className="button">All games <span className="arrow" aria-hidden>→</span></Link>
          </div>
        </div>
      )}
    </GameFrame>
  );
}
