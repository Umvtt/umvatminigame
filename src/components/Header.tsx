import { Link } from "react-router-dom";
import { SITE } from "../site";
import Mark from "./Mark";
import SoundToggle from "./SoundToggle";

export default function Header() {
  return (
    <header className="site-header">
      <div className="wrap header-inner">
        <Link to="/" viewTransition className="brand" aria-label={`${SITE.name}, all games`}>
          <Mark />
          <span>{SITE.name}</span>
        </Link>
        <SoundToggle />
      </div>
    </header>
  );
}
