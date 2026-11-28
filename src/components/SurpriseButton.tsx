import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { prefersReducedMotion } from "../hooks/useReducedMotion";
import { play } from "../lib/sound";
import { playableGames } from "../util";
import { tx } from "../lib/i18n";

/** Spins through the playable games for a moment, then opens one at random. */
export default function SurpriseButton({ exclude, className = "button button-ghost" }: { exclude?: string; className?: string }) {
  const navigate = useNavigate();
  const [label, setLabel] = useState<string | null>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const spin = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (label) return;
    // keep the button from jumping in width while names flick past
    e.currentTarget.style.minWidth = `${e.currentTarget.offsetWidth + 40}px`;
    const pool = playableGames().filter((g) => g.slug !== exclude);
    if (!pool.length) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (prefersReducedMotion()) {
      navigate(`/play/${pick.slug}`, { viewTransition: true });
      return;
    }
    // a quick slot-machine shuffle that slows down and lands on the pick
    const delays = [0, 60, 125, 195, 275, 370, 480];
    delays.forEach((d, i) => {
      timers.current.push(window.setTimeout(() => {
        const g = i === delays.length - 1 ? pick : pool[(Math.floor(Math.random() * pool.length) + i) % pool.length];
        setLabel(g.title);
        play(i === delays.length - 1 ? "success" : "tick");
      }, d));
    });
    timers.current.push(window.setTimeout(() => navigate(`/play/${pick.slug}`, { viewTransition: true }), 820));
  };

  return (
    <button type="button" className={`${className} surprise ${label ? "is-spinning" : ""}`} onClick={spin} aria-live="polite">
      <svg className="surprise-die" viewBox="0 0 20 20" width="16" height="16" aria-hidden>
        <rect x="3" y="3" width="14" height="14" rx="3" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="7.5" cy="7.5" r="1.2" fill="currentColor" />
        <circle cx="12.5" cy="12.5" r="1.2" fill="currentColor" />
        <circle cx="10" cy="10" r="1.2" fill="currentColor" />
      </svg>
      <span className="surprise-label"><span key={label ?? "idle"}>{label ?? tx("Surprise me", "Şaşırt beni")}</span></span>
    </button>
  );
}
