import { useEffect, useRef, type RefObject } from "react";

export type PointerState = {
  x: number; y: number; down: boolean; inside: boolean;
  /** set true on press / release; the game clears them after reading */
  pressed: boolean; released: boolean;
};

/** Pointer position in the element's CSS pixels, plus press/release edges. Touch-friendly. */
export function usePointer(el: RefObject<HTMLElement | null>) {
  const p = useRef<PointerState>({ x: -1, y: -1, down: false, inside: false, pressed: false, released: false });
  useEffect(() => {
    const node = el.current;
    if (!node) return;
    const pos = (e: PointerEvent) => {
      const r = node.getBoundingClientRect();
      p.current.x = e.clientX - r.left;
      p.current.y = e.clientY - r.top;
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      node.setPointerCapture?.(e.pointerId);
      pos(e); p.current.down = true; p.current.pressed = true;
      e.preventDefault();
    };
    const move = (e: PointerEvent) => { pos(e); p.current.inside = true; };
    const up = (e: PointerEvent) => { pos(e); if (p.current.down) p.current.released = true; p.current.down = false; };
    const leave = () => { p.current.inside = false; };
    node.addEventListener("pointerdown", down);
    node.addEventListener("pointermove", move);
    node.addEventListener("pointerup", up);
    node.addEventListener("pointercancel", up);
    node.addEventListener("pointerleave", leave);
    return () => {
      node.removeEventListener("pointerdown", down);
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerup", up);
      node.removeEventListener("pointercancel", up);
      node.removeEventListener("pointerleave", leave);
    };
  }, [el]);
  return p;
}
