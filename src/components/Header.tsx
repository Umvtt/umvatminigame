import { Link } from "react-router-dom";
import { games } from "../games/registry";
import { SITE } from "../site";
import Mark from "./Mark";

export default function Header() {
  const available = games.filter((g) => g.component).length;
  return (
    <header className="site-header">
      <div className="wrap header-inner">
        <Link to="/" className="brand">
          <Mark />
          <span>{SITE.name}</span>
        </Link>
        <div className="header-meta mono">
          <span>{available} playable, {games.length - available} on the way</span>
        </div>
      </div>
    </header>
  );
}
