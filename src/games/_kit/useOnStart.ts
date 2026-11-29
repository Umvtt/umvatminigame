import { useEffect, useRef } from "react";

/** Runs `cb` when the countdown says "Go!" (and right away if the game is already live). */
export function useOnStart(cb: () => void) {
  const ref = useRef(cb);
  ref.current = cb;
  useEffect(() => {
    const run = () => ref.current();
    if (document.documentElement.dataset.playing === "1") run();
    window.addEventListener("doodad:start", run);
    return () => window.removeEventListener("doodad:start", run);
  }, []);
}

/** Show a short note on the "Get ready" card (or clear it with null). */
export const setCountdownNote = (text: string | null) => window.dispatchEvent(new CustomEvent("doodad:note", { detail: text }));
