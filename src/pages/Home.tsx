import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Art from "../components/Art";
import GameRow from "../components/GameRow";
import Preview, { type Hovered } from "../components/Preview";
import Roll from "../components/Roll";
import SurpriseButton from "../components/SurpriseButton";
import { games } from "../games/registry";
import type { Game } from "../games/types";
import { inWords, pad2 } from "../lib/format";
import { usePlayed } from "../lib/progress";
import { SITE } from "../site";
import { dailyPick, vars } from "../util";

const isEditable = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
const matches = (g: Game, s: string) => [g.title, g.description, ...(g.tags ?? [])].join(" ").toLowerCase().includes(s);
const ALL_TAGS = [...new Set(games.filter((g) => g.component).flatMap((g) => g.tags ?? []))];

export default function Home() {
  const [q, setQ] = useState("");
  const [hover, setHover] = useState<Hovered>(null);
  const input = useRef<HTMLInputElement>(null);
  const played = usePlayed();
  const pick = useMemo(() => dailyPick(), []);

  useEffect(() => {
    document.title = SITE.name;
  }, []);

  // Press "/" to focus search (but never steal it while the user is typing elsewhere)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || isEditable(e.target)) return;
      e.preventDefault();
      input.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const s = q.trim().toLowerCase();
  const ready = games.filter((g) => g.component && (!s || matches(g, s)));
  const soon = games.filter((g) => !g.component && (!s || matches(g, s)));
  const total = ready.length + soon.length;
  const playableCount = games.filter((g) => g.component).length;
  const triedCount = games.filter((g) => g.component && played[g.slug]).length;

  return (
    <>
      <section className="hero">
        <div className="hero-main">
          <h1 className="display">
            <span className="line" style={vars({ "--i": 0 })}><span>{inWords(playableCount)} small games.</span></span>
            <span className="line" style={vars({ "--i": 1 })}>
              <span className="muted">{games.length > playableCount ? `${inWords(games.length - playableCount)} on the way.` : "More soon."}</span>
            </span>
          </h1>
          <p className="lede fade-in" style={vars({ "--delay": "0.3s" })}>{SITE.description}</p>
          <div className="actions fade-in" style={vars({ "--delay": "0.4s" })}>
            <Link to={`/play/${pick.slug}`} viewTransition className="button button-lg">
              Play {pick.title} <span className="arrow" aria-hidden>→</span>
            </Link>
            <SurpriseButton className="button button-ghost button-lg" />
          </div>
          <p className="hero-meta mono fade-in" style={vars({ "--delay": "0.5s" })}>
            {playableCount} playable
            {games.length > playableCount && <> <span aria-hidden>·</span> {games.length - playableCount} on the way</>}
            {triedCount > 0 && <> <span aria-hidden>·</span> you've tried {triedCount} of {playableCount}</>}
          </p>
        </div>

        <Link to={`/play/${pick.slug}`} viewTransition className={`today accent-${pick.accent} fade-in`} style={vars({ "--delay": "0.25s" })} aria-label={`Today's pick: ${pick.title}. ${pick.description}`}>
          <span className="today-top mono" aria-hidden>
            <span>Today's pick</span>
            <span>{new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
          </span>
          <span className="today-art" aria-hidden><Art name={pick.art} /></span>
          <span className="today-foot" aria-hidden>
            <span className="today-title">{pick.title}</span>
            <span className="today-desc">{pick.description}</span>
          </span>
        </Link>
      </section>

      <section className="index" id="index" aria-labelledby="index-title">
        <div className="index-bar">
          <h2 id="index-title" className="eyebrow mono">Play now</h2>
          <label className="search">
            <span className="visually-hidden">Search games</span>
            <svg className="search-icon" viewBox="0 0 24 24" width="15" height="15" aria-hidden>
              <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="M16 16l4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <input
              ref={input}
              type="search"
              placeholder="Search games"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && setQ("")}
              aria-describedby="search-count"
            />
            {q ? (
              <button type="button" className="search-clear" onClick={() => { setQ(""); input.current?.focus(); }} aria-label="Clear search">×</button>
            ) : (
              <kbd className="mono" aria-hidden>/</kbd>
            )}
          </label>
          <span id="search-count" className="count mono" aria-live="polite">
            <Roll value={pad2(total)} /> <span aria-hidden>/</span><span className="visually-hidden">of</span> {pad2(games.length)}
          </span>
        </div>

        {ready.length > 0 && (
          <ul className="rows" onMouseLeave={() => setHover(null)} onBlur={() => setHover(null)}>
            {ready.map((g, i) => <GameRow key={g.slug} game={g} order={i} played={Boolean(played[g.slug])} onHover={setHover} />)}
          </ul>
        )}

        {soon.length > 0 && (
          <>
            <h2 className="index-sub eyebrow mono">On the way</h2>
            <ul className="rows rows-soon" onMouseLeave={() => setHover(null)} onBlur={() => setHover(null)}>
              {soon.map((g, i) => <GameRow key={g.slug} game={g} order={i} played={false} onHover={setHover} />)}
            </ul>
          </>
        )}

        {total === 0 && (
          <div className="empty" role="status">
            <svg className="empty-art" viewBox="0 0 120 80" aria-hidden>
              <circle cx="50" cy="36" r="20" />
              <path d="M64 50 L84 70" />
              <path className="y" d="M42 30 Q50 24 58 30" />
              <circle className="y" cx="44" cy="40" r="1.5" />
              <circle className="y" cx="56" cy="40" r="1.5" />
            </svg>
            <p className="empty-title">Nothing called “{q.trim()}”.</p>
            <p className="empty-text">Try one of these instead:</p>
            <div className="chips">
              {ALL_TAGS.map((t) => (
                <button key={t} type="button" className="chip mono" onClick={() => setQ(t)}>{t}</button>
              ))}
            </div>
            <button type="button" className="button button-ghost button-sm" onClick={() => { setQ(""); input.current?.focus(); }}>Clear search</button>
          </div>
        )}
      </section>
      <Preview hovered={hover} />
    </>
  );
}
