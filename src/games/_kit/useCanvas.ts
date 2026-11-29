import { useEffect, useRef, useState } from "react";
import { sketchify } from "./sketch";

/**
 * A crisp canvas that fills its wrapper: handles device pixel ratio and resizing.
 * Draw in CSS pixels; `size` is the current width/height in CSS pixels.
 */
export function useCanvas<T extends HTMLElement = HTMLDivElement>() {
  const wrap = useRef<T>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0, dpr: 1 });

  useEffect(() => {
    const el = wrap.current, cv = canvas.current;
    if (!el || !cv) return;
    const fit = () => {
      const r = el.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(r.width * dpr);
      cv.height = Math.round(r.height * dpr);
      cv.style.width = `${r.width}px`;
      cv.style.height = `${r.height}px`;
      const g = cv.getContext("2d");
      g?.setTransform(dpr, 0, 0, dpr, 0, 0);
      sketchify(g, { ink: getComputedStyle(el).getPropertyValue("--fg").trim() || undefined });
      setSize({ w: r.width, h: r.height, dpr });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return { wrap, canvas, size, ctx: () => canvas.current?.getContext("2d") ?? null };
}
