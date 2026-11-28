import { useEffect } from "react";
import { Link } from "react-router-dom";
import { SITE } from "../site";
import { vars } from "../util";
import { tx } from "../lib/i18n";

export default function NotFound({ message }: { message?: string }) {
  useEffect(() => {
    document.title = `${tx("Not found", "Bulunamadı")} · ${SITE.name}`;
  }, []);
  return (
    <div className="game-page not-found">
      <p className="eyebrow mono fade-in">{tx("Error 404", "Hata 404")}</p>
      <h1 className="display display-sm">
        <span className="line" style={vars({ "--i": 0 })}><span>{tx("Nothing here.", "Burada bir şey yok.")}</span></span>
      </h1>
      <p className="lede fade-in" style={vars({ "--delay": "0.35s" })}>{message ?? tx("This link doesn't lead anywhere. It might have a typo in it.", "Bu bağlantı hiçbir yere çıkmıyor. Belki bir yazım hatası vardır.")}</p>
      <Link to="/" viewTransition className="button fade-in" style={vars({ "--delay": "0.45s" })}>{tx("All games", "Tüm oyunlar")} <span className="arrow" aria-hidden>→</span></Link>
    </div>
  );
}
