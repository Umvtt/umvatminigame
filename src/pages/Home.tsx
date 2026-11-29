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
import { tx } from "../lib/i18n";

const isEditable = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
const matches = (g: Game, s: string) => [g.title, g.description, ...(g.tags ?? [])].join(" ").toLocaleLowerCase(tx("en", "tr")).includes(s);
const allTags = () => [...new Set(games.filter((g) => g.component).flatMap((g) => g.tags ?? []))];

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

  const s = q.trim().toLocaleLowerCase(tx("en", "tr"));
  const ready = games.filter((g) => g.component && (!s || matches(g, s)));
  const soon = games.filter((g) => !g.component && (!s || matches(g, s)));
  const total = ready.length + soon.length;
  const playableCount = games.filter((g) => g.component).length;
  const triedCount = games.filter((g) => g.component && played[g.slug]).length;
  const soonCount = games.length - playableCount;
  const line1 = tx(`${inWords(playableCount)} small games.`, `${inWords(playableCount)} küçük oyun.`);
  const line2 = soonCount > 0 ? tx(`${inWords(soonCount)} on the way.`, `${inWords(soonCount)} tane daha yolda.`) : tx("More soon.", "Fazlası yakında.");

  return (
    <>
      <section className="hero">
        <div className="hero-main">
          <h1 className="display" style={vars({ "--len": Math.max(line1.length, line2.length) })}>
            <span className="line" style={vars({ "--i": 0 })}><span>{line1}</span></span>
            <span className="line" style={vars({ "--i": 1 })}>
              <span className="muted">{line2}</span>
            </span>
          </h1>
          <p className="lede fade-in" style={vars({ "--delay": "0.3s" })}>{SITE.description}</p>
          <div className="actions fade-in" style={vars({ "--delay": "0.4s" })}>
            <Link to={`/play/${pick.slug}`} viewTransition className="button button-lg">
              {tx(`Play ${pick.title}`, `${pick.title} oyna`)} <span className="arrow" aria-hidden>→</span>
            </Link>
            <SurpriseButton className="button button-ghost button-lg" />
          </div>
          <p className="hero-meta mono fade-in" style={vars({ "--delay": "0.5s" })}>
            {playableCount} {tx("playable", "oynanabilir")}
            {games.length > playableCount && <> <span aria-hidden>·</span> {games.length - playableCount} {tx("on the way", "yolda")}</>}
            {triedCount > 0 && <> <span aria-hidden>·</span> {tx(`you've tried ${triedCount} of ${playableCount}`, `${playableCount} oyunun ${triedCount} tanesini denedin`)}</>}
          </p>
        </div>

        <Link to={`/play/${pick.slug}`} viewTransition className={`today accent-${pick.accent} fade-in`} style={vars({ "--delay": "0.25s" })} aria-label={`${tx("Today's pick", "Günün oyunu")}: ${pick.title}. ${pick.description}`}>
          <span className="today-top mono" aria-hidden>
            <span>{tx("Today's pick", "Günün oyunu")}</span>
            <span>{new Date().toLocaleDateString(tx("en", "tr"), { month: "short", day: "numeric" })}</span>
          </span>
          <span className="today-art" aria-hidden><Art name={pick.art} eager /></span>
          <span className="today-foot" aria-hidden>
            <span className="today-title">{pick.title}</span>
            <span className="today-desc">{pick.description}</span>
          </span>
        </Link>
      </section>

      <section className="index" id="index" aria-labelledby="index-title">
        <div className="index-bar">
          <h2 id="index-title" className="eyebrow mono">{tx("Play now", "Hemen oyna")}</h2>
          <label className="search">
            <span className="visually-hidden">{tx("Search games", "Oyun ara")}</span>
            <svg className="search-icon" viewBox="0 0 24 24" width="15" height="15" aria-hidden>
              <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="M16 16l4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <input
              ref={input}
              type="search"
              placeholder={tx("Search games", "Oyun ara")}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && setQ("")}
              aria-describedby="search-count"
            />
            {q ? (
              <button type="button" className="search-clear" onClick={() => { setQ(""); input.current?.focus(); }} aria-label={tx("Clear search", "Aramayı temizle")}>×</button>
            ) : (
              <kbd className="mono" aria-hidden>/</kbd>
            )}
          </label>
          <span id="search-count" className="count mono" aria-live="polite">
            <Roll value={pad2(total)} /> <span aria-hidden>/</span><span className="visually-hidden">{tx("of", "/")}</span> {pad2(games.length)}
          </span>
        </div>

        {ready.length > 0 && (
          <ul className="rows" onMouseLeave={() => setHover(null)} onBlur={() => setHover(null)}>
            {ready.map((g, i) => <GameRow key={g.slug} game={g} order={i} played={Boolean(played[g.slug])} onHover={setHover} />)}
          </ul>
        )}

        {soon.length > 0 && (
          <>
            <h2 className="index-sub eyebrow mono">{tx("On the way", "Yolda")}</h2>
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
            <p className="empty-title">{tx(`Nothing called “${q.trim()}”.`, `“${q.trim()}” diye bir oyun yok.`)}</p>
            <p className="empty-text">{tx("Try one of these instead:", "Bunlardan birini dene:")}</p>
            <div className="chips">
              {allTags().map((t) => (
                <button key={t} type="button" className="chip mono" onClick={() => setQ(t)}>{t}</button>
              ))}
            </div>
            <button type="button" className="button button-ghost button-sm" onClick={() => { setQ(""); input.current?.focus(); }}>{tx("Clear search", "Aramayı temizle")}</button>
          </div>
        )}
      </section>
      <Preview hovered={hover} />
    </>
  );
}
