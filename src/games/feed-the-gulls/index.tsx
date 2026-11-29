import { useRef, useState } from "react";
import { useCanvas, useLoop } from "../_kit";

/**
 * Feed the Gulls: starter. Design: docs/new-games.md (#13).
 * Not playable yet: add `component: () => import("./feed-the-gulls")` in registry.ts when it's built.
 */
export const BEST_KEY = "feed-the-gulls:best";

type State = { t: number; score: number };

export default function FeedTheGulls() {
  const { wrap, canvas, size, ctx } = useCanvas();
  const [phase, setPhase] = useState<"ready" | "play" | "done">("ready");
  const state = useRef<State>({ t: 0, score: 0 });

  useLoop(
    (dt) => {
      if (phase !== "play") return;
      state.current.t += dt;
      // TODO: game rules
    },
    () => {
      const c = ctx();
      if (!c) return;
      c.clearRect(0, 0, size.w, size.h);
      // TODO: draw with drawSprite(...) from ../_kit
    },
  );

  return (
    <div className="kit-stage" ref={wrap}>
      <canvas ref={canvas} />
      {phase === "ready" && <button type="button" className="button button-lg kit-start" onClick={() => setPhase("play")}>Start</button>}
    </div>
  );
}
