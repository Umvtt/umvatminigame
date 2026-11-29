import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { usePlayed } from "../lib/progress";
import { suggestNext } from "../util";
import ShareButton from "./ShareButton";
import { useEffect, useRef } from "react";
import { confetti } from "../lib/celebrate";
import { tx } from "../lib/i18n";

/**
 * The shared end-of-game panel: what happened, the important number, and what to do next
 * (play again, copy the result, or move on to another game).
 */
export default function Result({
  slug, eyebrow, title, stat, children, onReplay, replayLabel, share,
}: {
  /** which game this is (kept for callers; used to label the panel) */
  slug: string;
  eyebrow: string;
  title: ReactNode;
  stat?: { value: ReactNode; label: string };
  children?: ReactNode;
  onReplay: () => void;
  replayLabel?: string;
  share?: string;
}) {
  const played = usePlayed();
  const next = suggestNext(slug, played);
  // a new personal best gets confetti
  const box = useRef<HTMLElement>(null);
  const best = typeof eyebrow === "string" && /new best|yeni rekor/i.test(eyebrow);
  useEffect(() => { if (best) window.setTimeout(() => confetti(box.current?.querySelector(".result-title") ?? undefined), 150); }, [best]);
  return (
    <section ref={box} className={`result ${best ? "is-best" : ""}`} aria-live="polite" data-game={slug}>
      <div className="result-head">
        <div>
          <p className="eyebrow mono">{eyebrow}</p>
          <h2 className="result-title">{title}</h2>
        </div>
        {stat && (
          <div className="result-stat">
            <strong className="mono">{stat.value}</strong>
            <span className="mono">{stat.label}</span>
          </div>
        )}
      </div>
      {children && <div className="result-body">{children}</div>}
      <div className="result-actions">
        <button type="button" className="button" onClick={onReplay} autoFocus>
          {replayLabel ?? tx("Play again", "Tekrar oyna")} <span className="arrow" aria-hidden>↻</span>
        </button>
        {share && <ShareButton text={share} />}
        {next && (
          <Link to={`/play/${next.slug}`} viewTransition className={`next-link accent-${next.accent}`}>
            <span className="mono">{played[next.slug] ? tx("Try next", "Sıradaki") : tx("Not played yet", "Henüz oynamadın")}</span>
            <span className="next-title">{next.title} <span className="arrow" aria-hidden>→</span></span>
          </Link>
        )}
      </div>
    </section>
  );
}
