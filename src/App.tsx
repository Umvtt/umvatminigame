import { useEffect } from "react";
import { Outlet, ScrollRestoration, useLocation, useMatch } from "react-router-dom";
import Footer from "./components/Footer";
import Header from "./components/Header";
import { preloadAll } from "./games/loader";
import { getGame } from "./games/registry";
import { useLang } from "./lib/i18n";

export default function App() {
  const location = useLocation();
  // switching language re-renders (and restarts) the current page
  const lang = useLang();
  const play = useMatch("/play/:slug");
  // game pages are full-screen and bring their own bar
  const arcade = Boolean(play && getGame(play.params.slug ?? ""));

  useEffect(() => {
    // fetch every game's code once the page is idle, so opening one is instant
    const ric = (window as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    if (typeof ric === "function") ric(preloadAll, { timeout: 2000 });
    else window.setTimeout(preloadAll, 800);
  }, []);

  return (
    <>
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden className="defs">
        <defs>
          <pattern id="hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="4" stroke="currentColor" strokeWidth="0.8" />
          </pattern>
          {/* shading overlays for the illustrations */}
          <linearGradient id="ga-shade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.3" />
          </linearGradient>
          <linearGradient id="ga-sheen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.75" />
            <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="ga-cyl" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#000" stopOpacity="0.18" />
            <stop offset="0.28" stopColor="#fff" stopOpacity="0.28" />
            <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.3" />
          </linearGradient>
          <radialGradient id="ga-sphere" cx="0.36" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
            <stop offset="0.35" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.8" stopColor="#000" stopOpacity="0.22" />
            <stop offset="1" stopColor="#000" stopOpacity="0.4" />
          </radialGradient>
        </defs>
      </svg>
      {!arcade && <Header />}
      <main className={arcade ? "is-arcade" : "wrap"}>
        <div className="page" key={`${location.pathname}:${lang}`}>
          <Outlet />
        </div>
      </main>
      {!arcade && <Footer />}
      <ScrollRestoration />
    </>
  );
}
