import { Suspense, useEffect } from "react";
import { useParams } from "react-router-dom";
import GameFrame from "../components/GameFrame";
import { gameComponent } from "../games/loader";
import { getGame } from "../games/registry";
import { SITE } from "../site";
import NotFound from "./NotFound";
import { tx } from "../lib/i18n";

function Loading() {
  return (
    <div className="loader" role="status">
      <span className="loader-dots" aria-hidden><i /><i /><i /></span>
      <span className="mono">{tx("Setting up", "Hazırlanıyor")}</span>
    </div>
  );
}

export default function Play() {
  const { slug = "" } = useParams();
  const game = getGame(slug);

  useEffect(() => {
    if (game) document.title = `${game.title} · ${SITE.name}`;
  }, [game]);

  if (!game) return <NotFound message={tx("There's no game at this address.", "Bu adreste bir oyun yok.")} />;
  const Component = gameComponent(game);

  return (
    <GameFrame key={game.slug} game={game}>
      {Component && (
        <Suspense fallback={<Loading />}>
          <Component />
        </Suspense>
      )}
    </GameFrame>
  );
}
