/**
 * Confetti and sparkles for the DOM (end screens and non-canvas games). Uses the Web Animations
 * API, cleans up after itself, and does almost nothing with reduced motion.
 */
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const COLORS = ["var(--game)", "#f2c230", "#e85d4a", "#3a86d6", "#2a9d8f", "#9b85f0"];

function layer() {
  let l = document.getElementById("fx-layer");
  if (!l) {
    l = document.createElement("div");
    l.id = "fx-layer";
    l.setAttribute("aria-hidden", "true");
    Object.assign(l.style, { position: "fixed", inset: "0", pointerEvents: "none", zIndex: "60", overflow: "hidden" });
    document.body.appendChild(l);
  }
  return l;
}

/** A burst of confetti from a point (or the centre of an element). */
export function confetti(from?: Element | { x: number; y: number }, n = 36) {
  if (reduced()) n = 0;
  const l = layer();
  let x = window.innerWidth / 2, y = window.innerHeight / 3;
  if (from instanceof Element) { const r = from.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
  else if (from) { x = from.x; y = from.y; }
  for (let i = 0; i < n; i++) {
    const el = document.createElement("i");
    const w = 5 + Math.random() * 6;
    Object.assign(el.style, { position: "absolute", left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${w * 0.5}px`, background: COLORS[i % COLORS.length], borderRadius: "1px" });
    l.appendChild(el);
    const a = Math.random() * Math.PI * 2, v = 120 + Math.random() * 260;
    const dx = Math.cos(a) * v, dy = Math.sin(a) * v - 180;
    el.animate(
      [{ transform: "translate(0,0) rotate(0deg)", opacity: 1 }, { transform: `translate(${dx}px, ${dy + 420}px) rotate(${Math.random() * 720}deg)`, opacity: 0 }],
      { duration: 1100 + Math.random() * 600, easing: "cubic-bezier(.2,.7,.4,1)" },
    ).onfinish = () => el.remove();
  }
}

/** A small ring of sparkles around an element: for "correct!" moments. */
export function sparkle(target: Element | null, color = "var(--game)") {
  if (!target || reduced()) return;
  const r = target.getBoundingClientRect(), l = layer();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  for (let i = 0; i < 10; i++) {
    const el = document.createElement("i");
    Object.assign(el.style, { position: "absolute", left: `${cx}px`, top: `${cy}px`, width: "6px", height: "6px", marginLeft: "-3px", marginTop: "-3px", borderRadius: "50%", background: color });
    l.appendChild(el);
    const a = (i / 10) * Math.PI * 2, d = Math.max(r.width, r.height) / 2 + 14;
    el.animate([{ transform: "translate(0,0) scale(1)", opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d}px) scale(0.3)`, opacity: 0 }], { duration: 600, easing: "ease-out" }).onfinish = () => el.remove();
  }
}

/** A quick shake of an element: for "wrong" moments. */
export function nudge(target: Element | null) {
  if (!target || reduced()) return;
  (target as HTMLElement).animate([{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(5px)" }, { transform: "translateX(-3px)" }, { transform: "translateX(0)" }], { duration: 320 });
}
