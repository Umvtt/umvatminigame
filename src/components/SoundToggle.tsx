import { setSoundEnabled, useSoundEnabled } from "../lib/sound";
import { tx } from "../lib/i18n";

/** Sound is off until the player asks for it. */
export default function SoundToggle({ compact = false }: { compact?: boolean }) {
  const on = useSoundEnabled();
  return (
    <button
      type="button"
      className={`sound-toggle ${on ? "is-on" : ""} ${compact ? "is-compact" : ""}`}
      aria-pressed={on}
      aria-label={tx("Sound", "Ses")}
      onClick={() => setSoundEnabled(!on)}
      title={on ? tx("Turn sound off", "Sesi kapat") : tx("Turn sound on", "Sesi aç")}
    >
      <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden>
        <path d="M3 8h3l4-3v10l-4-3H3z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        {on ? (
          <path className="waves" d="M13 7.5c1 1.4 1 3.6 0 5M15.5 5.5c2 2.6 2 6.4 0 9" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        ) : (
          <path d="M13.5 8l4 4M17.5 8l-4 4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        )}
      </svg>
      <span className="mono sound-label" aria-hidden>{on ? tx("Sound on", "Ses açık") : tx("Sound off", "Ses kapalı")}</span>
    </button>
  );
}
