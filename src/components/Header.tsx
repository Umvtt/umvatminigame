import { Link } from "react-router-dom";
import { SITE } from "../site";
import Mark from "./Mark";
import SoundToggle from "./SoundToggle";
import { tx } from "../lib/i18n";
import LangToggle from "./LangToggle";

export default function Header() {
  return (
    <header className="site-header">
      <div className="wrap header-inner">
        <Link to="/" viewTransition className="brand" aria-label={`${SITE.name}, ${tx("all games", "tüm oyunlar")}`}>
          <Mark />
          <span>{SITE.name}</span>
        </Link>
        <div className="header-tools">
          <LangToggle />
          <SoundToggle />
        </div>
      </div>
    </header>
  );
}
