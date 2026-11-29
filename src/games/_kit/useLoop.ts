import { useEffect, useRef } from "react";

/**
 * A fixed-step game loop: `update(dt)` runs at a steady 120 Hz, `draw(alpha)` once per frame.
 * It pauses while the tab is hidden or the title screen is up (doodad:pause / doodad:start).
 */
export function useLoop(update: (dt: number) => void, draw: (alpha: number) => void, running = true) {
  const u = useRef(update), d = useRef(draw);
  u.current = update;
  d.current = draw;

  useEffect(() => {
    if (!running) return;
    const STEP = 1 / 120;
    let raf = 0, last = performance.now(), acc = 0;
    let paused = document.documentElement.dataset.playing === "0";
    const frame = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!paused && document.visibilityState === "visible") {
        acc += dt;
        while (acc >= STEP) { u.current(STEP); acc -= STEP; }
      }
      d.current(acc / STEP);
      raf = requestAnimationFrame(frame);
    };
    const onPause = () => { paused = true; };
    const onStart = () => { paused = false; last = performance.now(); acc = 0; };
    window.addEventListener("doodad:pause", onPause);
    window.addEventListener("doodad:start", onStart);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("doodad:pause", onPause);
      window.removeEventListener("doodad:start", onStart);
    };
  }, [running]);
}
