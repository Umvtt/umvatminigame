import type { ReactElement } from "react";
import { vars } from "../util";

/**
 * Fine line drawings, one per game (viewBox 160x110).
 *  - .draw   : plotted in (stroke-dash draw)            needs pathLength={1}
 *  - .part   : starts slightly apart and settles (--ex/--ey)
 *  - .y      : accent stroke     .hatch : accent hatch fill     .solid : fill matches the plate
 *  - .dash   : dashed guide line
 * Add a new one here, then use its key as `art` in src/games/registry.ts.
 */
const ex = (x: number, y: number) => vars({ "--ex": `${x}px`, "--ey": `${y}px` });
const d = (s: number) => vars({ "--d": `${s}s` });

export const ART: Record<string, ReactElement> = {
  hold: (
    <>
      <circle className="draw" pathLength={1} cx="80" cy="70" r="30" />
      <circle className="fade dash" cx="80" cy="70" r="38" />
      <circle className="draw y hatch" style={d(0.2)} pathLength={1} cx="80" cy="70" r="20" />
      <g className="part" style={ex(0, -10)}>
        <path className="draw solid" style={d(0.35)} pathLength={1} d="M71 6 V44 Q71 54 80 54 Q89 54 89 44 V6" />
        <path className="draw" style={d(0.5)} pathLength={1} d="M75 44 Q80 47 85 44" />
      </g>
      <path className="draw" style={d(0.6)} pathLength={1} d="M118 58 H146 M118 54 V62" />
      <text x="146" y="52" textAnchor="end" className="lbl">00:47.3</text>
    </>
  ),
  orbit: (
    <>
      <ellipse className="fade dash" cx="74" cy="56" rx="58" ry="30" />
      <g className="part" style={ex(-6, 4)}>
        <circle className="draw solid" pathLength={1} cx="74" cy="56" r="18" />
        <circle className="draw hatch" style={d(0.2)} pathLength={1} cx="74" cy="56" r="18" />
        <ellipse className="draw" style={d(0.3)} pathLength={1} cx="74" cy="56" rx="28" ry="7" />
      </g>
      <g className="part" style={ex(10, -6)}>
        <path className="draw y" style={d(0.45)} pathLength={1} d="M40 80 Q78 94 118 74" />
        <circle className="draw y solid" style={d(0.55)} pathLength={1} cx="124" cy="70" r="6" />
      </g>
      <text x="150" y="20" textAnchor="end" className="lbl">ORBITS 03</text>
    </>
  ),
  sprout: (
    <>
      <path className="draw" pathLength={1} d="M56 76 H104 L98 100 H62 Z" />
      <path className="draw" style={d(0.15)} pathLength={1} d="M54 76 H106" />
      <g className="part" style={ex(0, 8)}>
        <path className="draw" style={d(0.3)} pathLength={1} d="M80 76 C80 60 76 48 82 30" />
        <path className="draw y hatch" style={d(0.45)} pathLength={1} d="M80 56 C68 54 60 46 58 38 C70 38 78 44 80 56 Z" />
        <path className="draw y hatch" style={d(0.55)} pathLength={1} d="M81 44 C92 44 100 36 102 28 C90 28 82 34 81 44 Z" />
      </g>
      <text x="80" y="12" textAnchor="middle" className="lbl">DO NOT TOUCH</text>
    </>
  ),
  dots: (
    <>
      <rect className="draw" pathLength={1} x="22" y="14" width="116" height="72" rx="3" />
      <g className="part" style={ex(0, -6)}>
        {[
          [36, 28], [52, 40], [44, 62], [64, 24], [70, 52], [86, 34], [92, 66], [104, 26], [112, 50], [124, 34],
          [58, 72], [78, 72], [100, 42], [120, 70], [40, 46], [84, 50], [130, 58], [68, 38],
        ].map(([x, y], i) => (
          <circle key={i} className={`draw ${i % 5 === 0 ? "y" : ""}`} style={d(0.15 + i * 0.03)} pathLength={1} cx={x} cy={y} r="2.6" />
        ))}
      </g>
      <path className="draw" style={d(0.6)} pathLength={1} d="M22 98 H138 M22 94 V102 M138 94 V102" />
      <text x="80" y="96" textAnchor="middle" className="lbl">≈ 120 ?</text>
    </>
  ),
  elevator: (
    <>
      <rect className="draw" pathLength={1} x="48" y="24" width="64" height="80" />
      <g className="part" style={ex(-8, 0)}>
        <rect className="draw solid" style={d(0.2)} pathLength={1} x="50" y="26" width="29" height="76" />
      </g>
      <g className="part" style={ex(8, 0)}>
        <rect className="draw solid" style={d(0.25)} pathLength={1} x="81" y="26" width="29" height="76" />
      </g>
      <rect className="draw" style={d(0.4)} pathLength={1} x="64" y="6" width="32" height="12" />
      <text x="80" y="15" textAnchor="middle" className="lbl">12</text>
      <path className="draw y" style={d(0.55)} pathLength={1} d="M124 56 L130 48 L136 56 M124 70 L130 78 L136 70" />
    </>
  ),
  clock: (
    <>
      <circle className="draw" pathLength={1} cx="80" cy="60" r="34" />
      <path className="draw" style={d(0.2)} pathLength={1} d="M74 20 H86 M80 20 V26" />
      <path className="draw y" style={d(0.35)} pathLength={1} d="M80 60 L96 42" />
      <circle className="fade dash" cx="80" cy="60" r="26" />
      <text x="142" y="62" textAnchor="end" className="lbl">60.0?</text>
    </>
  ),
  rain: (
    <>
      <rect className="draw" pathLength={1} x="24" y="8" width="112" height="94" rx="3" />
      <path className="fade dash" d="M24 86 H136" />
      {[[48, 30, 0], [70, 52, 0.1], [92, 40, 0.2], [114, 22, 0.3]].map(([x, y, dl], i) => (
        <g key={i} className="part" style={ex(0, -10 - i * 3)}>
          <path className="fade dash" d={`M${x} 14 V${y - 10}`} />
          <path className={`draw ${i === 1 ? "y hatch" : "solid"}`} style={d(dl)} pathLength={1} d={`M${x} ${y - 7} C${x - 6} ${y}, ${x - 6} ${y + 7}, ${x} ${y + 7} C${x + 6} ${y + 7}, ${x + 6} ${y}, ${x} ${y - 7} Z`} />
        </g>
      ))}
      <text x="132" y="96" textAnchor="end" className="lbl">FINISH</text>
    </>
  ),
  plane: (
    <>
      <path className="fade dash" d="M14 92 C50 40 96 30 150 54" />
      <g className="part" style={ex(-8, 6)}>
        <path className="draw solid" pathLength={1} d="M40 66 L128 34 L74 74 Z" />
        <path className="draw y" style={d(0.25)} pathLength={1} d="M128 34 L66 82 L74 74" />
      </g>
      <text x="150" y="96" textAnchor="end" className="lbl">42.0 M</text>
    </>
  ),
  pixel: (
    <>
      {Array.from({ length: 6 }, (_, r) =>
        Array.from({ length: 9 }, (_, c) => (
          <rect
            key={`${r}-${c}`}
            className={`draw ${r === 3 && c === 6 ? "y hatch" : ""}`}
            style={d((r * 9 + c) * 0.008)}
            pathLength={1}
            x={26 + c * 12}
            y={14 + r * 12}
            width="10"
            height="10"
          />
        )),
      )}
      <g className="part" style={ex(10, 8)}>
        <circle className="draw" style={d(0.5)} pathLength={1} cx="104" cy="56" r="16" />
        <path className="draw" style={d(0.6)} pathLength={1} d="M116 68 L134 88" />
      </g>
    </>
  ),
};

export default function Art({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 160 110" role="img" aria-hidden className="art">
      {ART[name] ?? <circle className="draw" pathLength={1} cx="80" cy="55" r="34" />}
    </svg>
  );
}
