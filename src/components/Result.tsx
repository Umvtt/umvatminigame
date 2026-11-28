import type { ReactNode } from "react";
import ShareButton from "./ShareButton";

/**
 * The shared end-of-game panel: what happened, the important number, and what to do next
 * (play again or copy the result). The "Up next" card below every game suggests another one.
 */
export default function Result({
  slug, eyebrow, title, stat, children, onReplay, replayLabel = "Play again", share,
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
  return (
    <section className="result" aria-live="polite" data-game={slug}>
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
          {replayLabel} <span className="arrow" aria-hidden>↻</span>
        </button>
        {share && <ShareButton text={share} />}
      </div>
    </section>
  );
}
