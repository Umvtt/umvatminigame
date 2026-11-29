import type { Theme } from "./draw";

type Part = { x: number; y: number; vx: number; vy: number; life: number; size: number; color: string; g: number };
type Text = { x: number; y: number; text: string; color: string; life: number; size: number };

/**
 * Small game-feel effects for canvas games: bursts of particles, floating text and a little
 * screen shake. Call update(dt) in the game loop; wrap drawing in begin/end and call draw.
 */
export class Fx {
  parts: Part[] = [];
  texts: Text[] = [];
  shakeT = 0;
  shakePower = 0;
  /** the element to shake (usually the canvas) */
  el: HTMLElement | null = null;
  reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  burst(x: number, y: number, color: string, n = 14, speed = 160, gravity = 260) {
    if (this.reduced) n = Math.min(n, 4);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = speed * (0.35 + Math.random() * 0.65);
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.3, life: 1, size: 2 + Math.random() * 3, color, g: gravity });
    }
  }
  text(x: number, y: number, text: string, color: string, size = 16) {
    this.texts.push({ x, y, text, color, life: 1, size });
  }
  shake(power = 1) {
    if (this.reduced || !this.el) return;
    const k = 7 * power;
    this.el.animate([{ transform: "translate(0,0)" }, { transform: `translate(${-k}px, ${k * 0.4}px)` }, { transform: `translate(${k * 0.8}px, ${-k * 0.3}px)` }, { transform: `translate(${-k * 0.4}px, 0)` }, { transform: "translate(0,0)" }], { duration: 320, easing: "ease-out" });
  }
  update(dt: number) {
    for (const p of this.parts) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 1.4; }
    this.parts = this.parts.filter((p) => p.life > 0);
    for (const t of this.texts) { t.y -= 34 * dt; t.life -= dt * 1.1; }
    this.texts = this.texts.filter((t) => t.life > 0);
  }
  /** Call at the end of drawing: particles and text on top of the scene. */
  end(ctx: CanvasRenderingContext2D, t: Theme) {
    for (const p of this.parts) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.5 + p.life * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    for (const x of this.texts) {
      ctx.globalAlpha = Math.max(0, Math.min(1, x.life * 1.5));
      ctx.font = `600 ${x.size}px 'Schibsted Grotesk', sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 4;
      ctx.strokeStyle = t.surface;
      ctx.strokeText(x.text, x.x, x.y);
      ctx.fillStyle = x.color;
      ctx.fillText(x.text, x.x, x.y);
    }
    ctx.globalAlpha = 1;
  }
}
