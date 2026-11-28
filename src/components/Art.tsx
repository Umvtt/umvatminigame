import { useId, type CSSProperties, type ReactElement } from "react";
import { tx } from "../lib/i18n";
import { vars } from "../util";

/**
 * Illustrations, one per game. Each is a full-bleed scene on a 320×220 canvas
 * (cropped to fit its frame, so keep the subject inside the middle ~240×190).
 *
 * Colour classes (see .art in styles.css):
 *   .bg  backdrop        .p   paper         .g1–.g4  greys, light to dark    .k  ink
 *   .a   accent          .a1–.a3 lighter accent tints                        .ad darker accent
 *   .shadow  soft ground shadow     .hl  white highlight
 *   .shade / .sheen / .sph / .cyl   shading overlays (gradients defined in App.tsx)
 *   .n  no outline   .la accent outline   .lw thick   .lt thin   .lg grey outline   .dash dashed
 * Motion: wrap pieces in <g className="part" style={d(0.1)}> to fade them in, in order.
 *         .bob .spin .sway .blink .drift add a gentle idle loop.
 * Fixed colours (night sky, tea, terracotta) use style={F("#hex")}.
 */
const d = (s: number) => vars({ "--d": `${s}s` });
const F = (fill: string, extra?: CSSProperties): CSSProperties => ({ fill, ...extra });
const S = (stroke: string, extra?: CSSProperties): CSSProperties => ({ stroke, ...extra });

/** Deterministic scatter, so drawings look the same on every render. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function Bg({ floor = 172, tone = "g1" }: { floor?: number | null; tone?: string }) {
  return (
    <>
      <rect className="bg n" x="-40" y="-40" width="400" height="300" />
      {floor !== null && (
        <>
          <rect className={`${tone} n`} x="-40" y={floor} width="400" height={260 - floor} />
          <path className="lg lt" d={`M-40 ${floor} H360`} />
        </>
      )}
    </>
  );
}

const Shadow = ({ cx, cy, rx, ry = rx * 0.16 }: { cx: number; cy: number; rx: number; ry?: number }) => (
  <ellipse className="shadow" cx={cx} cy={cy} rx={rx} ry={ry} />
);

type Scene = (id: (s: string) => string) => ReactElement;

export const ART: Record<string, Scene> = {
  /* ── Don't Let Go: a big arcade button, held down ───────────────────────── */
  hold: () => (
    <>
      <Bg floor={176} />
      <g className="part">
        <Shadow cx={160} cy={182} rx={104} ry={16} />
        <path className="g3" d="M68 150 v18 a92 22 0 0 0 184 0 v-18" />
        <path className="cyl n" d="M68 150 v18 a92 22 0 0 0 184 0 v-18" />
        <ellipse className="g1" cx="160" cy="150" rx="92" ry="22" />
        <ellipse className="la lw" cx="160" cy="150" rx="78" ry="17" pathLength={100} strokeDasharray="64 100" style={{ strokeWidth: 4 }} />
        <ellipse className="lg lt" cx="160" cy="150" rx="78" ry="17" strokeDasharray="1 3" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const a = (i / 8) * Math.PI * 2;
          return <circle key={i} className="g4 n" cx={160 + Math.cos(a) * 86} cy={150 + Math.sin(a) * 20} r="1.6" />;
        })}
      </g>
      <g className="part" style={d(0.1)}>
        <path className="ad" d="M110 132 v10 a50 12 0 0 0 100 0 v-10" />
        <path className="cyl n" d="M110 132 v10 a50 12 0 0 0 100 0 v-10" />
        <ellipse className="a" cx="160" cy="132" rx="50" ry="12" />
        <ellipse className="hl" cx="146" cy="128" rx="24" ry="4" />
      </g>
      <g className="part" style={d(0.2)}>
        <path className="p" d="M141 -10 V104 q0 22 19 22 q19 0 19 -22 V-10 Z" />
        <path className="shade n" d="M141 -10 V104 q0 22 19 22 q19 0 19 -22 V-10 Z" opacity="0.5" />
        <path className="g1" d="M147 104 q13 11 26 0 v-13 q-13 -7 -26 0 z" />
        <path className="hl" d="M150 92 q10 -4 20 0 v4 q-10 -4 -20 0z" />
        <path className="lt" d="M148 60 q12 4 24 0 M150 66 q10 3 20 0" />
        <rect className="a1" x="133" y="-10" width="54" height="34" rx="4" />
        <path className="lt" d="M133 16 H187" />
      </g>
      <g className="part" style={d(0.3)}>
        <path className="la lw" d="M120 112 l-12 -6 M118 124 l-14 0 M200 112 l12 -6 M202 124 l14 0" />
      </g>
      <g className="part" style={d(0.35)}>
        <rect className="k" x="224" y="34" width="84" height="40" rx="7" />
        <rect className="n" x="230" y="40" width="72" height="28" rx="4" style={F("#0d1110")} />
        <text x="266" y="59" textAnchor="middle" className="lcd">00:47.3</text>
        <circle className="a n blink" cx="236" cy="46" r="2" />
      </g>
    </>
  ),

  /* ── Make a Moon: a ringed planet with moons on dotted orbits ───────────── */
  orbit: (id) => {
    const r = rng(7);
    return (
      <>
        <rect className="n" x="-40" y="-40" width="400" height="300" style={F("#0e1122")} />
        {Array.from({ length: 70 }, (_, i) => (
          <circle key={i} className={`n ${i % 9 === 0 ? "blink" : ""}`} cx={r() * 340 - 10} cy={r() * 240 - 10} r={r() < 0.85 ? 0.7 : 1.4} style={F("#fff", { opacity: 0.35 + r() * 0.6, animationDelay: `${r() * 3}s` })} />
        ))}
        <defs>
          <clipPath id={id("planet")}><circle cx="150" cy="112" r="44" /></clipPath>
          <clipPath id={id("front")}><rect x="40" y="114" width="240" height="60" transform="rotate(-14 150 114)" /></clipPath>
        </defs>
        <g className="part">
          <ellipse className="n" cx="150" cy="112" rx="132" ry="58" style={{ fill: "none", stroke: "#8a93c7", strokeWidth: 1, strokeDasharray: "2 6" }} />
        </g>
        <g className="part" style={d(0.1)}>
          <ellipse className="n" cx="150" cy="114" rx="80" ry="16" transform="rotate(-14 150 114)" style={{ fill: "none", stroke: "#c9cff0", strokeWidth: 7, opacity: 0.55 }} />
          <circle className="a n" cx="150" cy="112" r="44" />
          <g clipPath={`url(#${id("planet")})`}>
            <path className="a1 n" d="M100 92 Q150 82 200 96 L200 104 Q150 92 100 100Z" />
            <path className="ad n" d="M100 118 Q150 108 200 122 L200 132 Q150 118 100 128Z" opacity="0.7" />
            <path className="a2 n" d="M100 140 Q150 132 200 146 L200 150 Q150 138 100 144Z" />
            <ellipse className="ad n" cx="170" cy="122" rx="9" ry="5" opacity="0.8" />
          </g>
          <circle className="sph n" cx="150" cy="112" r="44" />
          <g clipPath={`url(#${id("front")})`}>
            <ellipse className="n" cx="150" cy="114" rx="80" ry="16" transform="rotate(-14 150 114)" style={{ fill: "none", stroke: "#e6e9fb", strokeWidth: 7 }} />
            <ellipse className="n" cx="150" cy="114" rx="80" ry="16" transform="rotate(-14 150 114)" style={{ fill: "none", stroke: "#9aa3d8", strokeWidth: 1, opacity: 0.8 }} />
          </g>
        </g>
        <g className="part" style={d(0.25)}>
          <path className="n" d="M40 150 Q120 182 236 160" style={{ fill: "none", stroke: "var(--ac)", strokeWidth: 3, opacity: 0.5, strokeLinecap: "round" }} />
          <circle className="n" cx="250" cy="154" r="11" style={F("#d8dbe6")} />
          <circle className="n" cx="246" cy="151" r="2.6" style={F("#aeb3c4")} />
          <circle className="n" cx="254" cy="158" r="1.8" style={F("#aeb3c4")} />
          <circle className="sph n" cx="250" cy="154" r="11" />
        </g>
        <g className="part" style={d(0.35)}>
          <circle className="n" cx="58" cy="70" r="6" style={F("#c9ccd8")} />
          <circle className="sph n" cx="58" cy="70" r="6" />
        </g>
        <text x="300" y="26" textAnchor="end" style={F("#aeb4dc")}>ORBITS 03</text>
      </>
    );
  },

  /* ── Leave It Alone: a potted plant in a patch of sunlight ──────────────── */
  sprout: () => (
    <>
      <Bg floor={180} />
      <path className="n" d="M190 -20 L320 -20 L250 190 L110 190 Z" style={F("#fff6d6", { opacity: 0.55 })} />
      <g className="part">
        <Shadow cx={160} cy={188} rx={62} ry={9} />
        <path className="n" d="M112 132 H208 L196 188 H124 Z" style={F("#c8714a")} />
        <path className="cyl n" d="M112 132 H208 L196 188 H124 Z" />
        <rect className="n" x="104" y="122" width="112" height="16" rx="3" style={F("#d8825a")} />
        <rect className="shade n" x="104" y="122" width="112" height="16" rx="3" opacity="0.4" />
        <path className="lt" d="M112 132 H208 L196 188 H124 Z M104 122 h112 v16 h-112z" />
        <ellipse className="n" cx="160" cy="124" rx="50" ry="4" style={F("#4a3326")} />
      </g>
      <g className="part sway" style={d(0.15)}>
        <path className="lw" d="M160 124 C160 100 154 76 162 40" style={S("var(--ac-d)")} />
        {[
          ["M160 104 C138 104 118 92 112 74 C134 72 154 84 160 104 Z", "a1", "M158 102 C146 94 130 84 116 76"],
          ["M161 86 C182 84 200 70 204 52 C182 52 164 66 161 86 Z", "a", "M163 84 C176 76 190 64 201 55"],
          ["M160 66 C144 62 132 48 132 34 C148 36 158 48 160 66 Z", "a", "M159 63 C150 54 140 44 134 37"],
          ["M162 46 C172 38 178 26 176 14 C166 18 160 30 162 46 Z", "a1", "M162 44 C166 34 172 24 175 17"],
        ].map(([p, c, v], i) => (
          <g key={i}>
            <path className={c} d={p} />
            <path className="shade n" d={p} opacity="0.35" />
            <path className="lt" d={v} style={S("var(--ac-d)")} />
          </g>
        ))}
      </g>
      <g className="part" style={d(0.3)}>
        <path className="lt" d="M222 182 V136" />
        <rect className="p" x="206" y="118" width="64" height="22" rx="2" transform="rotate(-6 238 129)" />
        <text x="238" y="133" textAnchor="middle" transform="rotate(-6 238 129)" className="tk">SHH</text>
      </g>
      {[[226, 46], [250, 80], [206, 96], [236, 120]].map(([x, y], i) => (
        <circle key={i} className="n drift" cx={x} cy={y} r="1.6" style={F("#e8c66a", { animationDelay: `${i * 0.7}s` })} />
      ))}
    </>
  ),

  /* ── Ballpark: dots flashing on a dark screen ───────────────────────────── */
  dots: () => {
    const r = rng(42);
    return (
      <>
        <Bg floor={184} />
        <g className="part">
          <Shadow cx={160} cy={190} rx={120} ry={8} />
          <rect className="k" x="28" y="16" width="264" height="160" rx="12" />
          <rect className="n" x="38" y="26" width="244" height="136" rx="6" style={F("#0f1312")} />
          {Array.from({ length: 64 }, (_, i) => {
            const x = 48 + r() * 224, y = 36 + r() * 116, s = 1.6 + r() * 3;
            return <circle key={i} className={`n ${i % 6 === 0 ? "a" : ""}`} cx={x} cy={y} r={s} style={i % 6 === 0 ? undefined : F("#e9ece9", { opacity: 0.85 })} />;
          })}
          <rect className="n" x="38" y="156" width="244" height="6" style={F("#1c2220")} />
          <rect className="a n" x="38" y="156" width="96" height="6" />
          <path className="n" d="M38 26 h244 v40 Q160 50 38 72 Z" style={F("#fff", { opacity: 0.05 })} />
          <circle className="g2 n" cx="160" cy="170" r="2" />
        </g>
        <g className="part" style={d(0.25)}>
          <rect className="p" x="214" y="128" width="82" height="62" rx="3" transform="rotate(5 255 159)" />
          <path className="lg lt" d="M222 146 h66 M222 158 h66 M222 170 h66" transform="rotate(5 255 159)" />
          <text x="255" y="166" textAnchor="middle" transform="rotate(5 255 159)" className="hand">≈ 120?</text>
        </g>
      </>
    );
  },

  /* ── Elevator: brushed steel doors, a plant peeking through ─────────────── */
  elevator: () => (
    <>
      <Bg floor={190} tone="g2" />
      {Array.from({ length: 9 }, (_, i) => <path key={i} className="lg lt" d={`M${-20 + i * 44} 190 l-30 40`} />)}
      <g className="part">
        <rect className="g3" x="70" y="22" width="180" height="170" rx="3" />
        <rect className="g4 n" x="78" y="30" width="164" height="162" />
        <rect className="g1" x="82" y="34" width="77" height="158" />
        <rect className="g1" x="161" y="34" width="77" height="158" />
        {Array.from({ length: 26 }, (_, i) => <path key={i} className="n" d={`M${84 + i * 6} 36 V190`} style={{ stroke: "#fff", strokeWidth: 0.6, opacity: 0.35 }} />)}
        <rect className="sheen n" x="82" y="34" width="156" height="158" opacity="0.5" />
        <path className="lt" d="M160 34 V192" />
      </g>
      <g className="part sway" style={d(0.2)}>
        <path className="a" d="M160 96 C176 84 196 84 206 92 C194 102 176 104 160 100 Z" />
        <path className="a1" d="M160 130 C172 114 192 110 204 116 C194 128 176 134 160 134 Z" />
        <path className="lt" d="M160 98 C176 94 190 92 202 92 M160 132 C172 124 186 118 200 117" style={S("var(--ac-d)")} />
      </g>
      <g className="part" style={d(0.3)}>
        <rect className="k" x="128" y="2" width="64" height="16" rx="3" />
        <text x="172" y="14.5" textAnchor="middle" className="lcd sm">12</text>
        <path className="a n" d="M140 14 l5 -7 l5 7 z" />
      </g>
      <g className="part" style={d(0.4)}>
        <rect className="g2" x="262" y="92" width="22" height="50" rx="4" />
        <circle className="a" cx="273" cy="106" r="5" />
        <circle className="hl" cx="271" cy="104" r="1.6" />
        <circle className="p" cx="273" cy="126" r="5" />
      </g>
    </>
  ),

  /* ── Internal Clock: a stopwatch with no numbers ────────────────────────── */
  clock: () => (
    <>
      <Bg floor={184} />
      <g className="part">
        <Shadow cx={160} cy={190} rx={70} ry={8} />
        <rect className="g3" x="148" y="10" width="24" height="18" rx="3" />
        <rect className="g2" x="142" y="2" width="36" height="12" rx="5" />
        <rect className="g3" x="208" y="30" width="18" height="12" rx="3" transform="rotate(40 217 36)" />
        <circle className="g3" cx="160" cy="108" r="76" />
        <circle className="cyl n" cx="160" cy="108" r="76" />
        <circle className="g1" cx="160" cy="108" r="66" />
        <circle className="p" cx="160" cy="108" r="62" />
      </g>
      <g className="part" style={d(0.15)}>
        {Array.from({ length: 60 }, (_, i) => {
          const a = (i / 60) * Math.PI * 2, long = i % 5 === 0;
          const r1 = long ? 50 : 55;
          return <path key={i} className={long ? "" : "lt lg"} d={`M${160 + Math.sin(a) * r1} ${108 - Math.cos(a) * r1} L${160 + Math.sin(a) * 59} ${108 - Math.cos(a) * 59}`} />;
        })}
        <path className="a2 n" d="M160 108 L160 50 A58 58 0 0 1 210 79 Z" />
        <circle className="g1" cx="160" cy="136" r="13" />
        <path className="lt" d="M160 136 l0 -9" />
        <text x="160" y="96" textAnchor="middle" className="big">?</text>
      </g>
      <g className="part" style={d(0.3)}>
        <path className="la" d="M160 108 L206 76" style={{ strokeWidth: 3 }} />
        <path className="k n" d="M160 108 L150 120" style={{ stroke: "var(--art-ink)", strokeWidth: 3 }} />
        <circle className="a" cx="160" cy="108" r="5" />
        <path className="hl" d="M110 70 A60 60 0 0 1 160 46 L160 52 A54 54 0 0 0 116 74 Z" opacity="0.6" />
      </g>
      <text x="300" y="28" textAnchor="end">60.0?</text>
    </>
  ),

  /* ── Paper Plane Lab: a folded plane over a measured field ──────────────── */
  plane: () => (
    <>
      <rect className="a3 n" x="-40" y="-40" width="400" height="300" />
      <g className="part drift">
        <path className="p n" d="M40 56 q6 -14 22 -10 q8 -12 22 -4 q14 0 14 12 h-58z" opacity="0.9" />
        <path className="p n" d="M228 30 q5 -10 16 -7 q7 -9 17 -2 q11 1 10 9 h-43z" opacity="0.8" />
      </g>
      <rect className="g1 n" x="-40" y="172" width="400" height="80" />
      <path className="lg lt" d="M-40 172 H360" />
      {Array.from({ length: 14 }, (_, i) => (
        <g key={i}>
          <path className="lt" d={`M${10 + i * 24} 172 v${i % 5 === 0 ? 10 : 5}`} />
          {i % 5 === 0 && <text x={10 + i * 24} y="196" textAnchor="middle" className="tk">{i * 2}</text>}
        </g>
      ))}
      <g className="part">
        <path className="dash la" d="M20 160 C80 70 170 50 270 118" />
        <path className="la lt" d="M262 122 V172" />
        <path className="a" d="M262 122 h22 l-6 6 l6 6 h-22z" />
        <text x="296" y="160" textAnchor="end" className="tk">42.0 m</text>
      </g>
      <g className="part bob" style={d(0.15)}>
        <Shadow cx={140} cy={178} rx={40} ry={4} />
        <path className="p" d="M80 104 L206 58 L132 112 Z" />
        <path className="g2" d="M132 112 L206 58 L120 134 Z" />
        <path className="g1" d="M132 112 L120 134 L112 112 Z" />
        <path className="shade n" d="M132 112 L206 58 L120 134 Z" opacity="0.5" />
        <path className="lt" d="M132 112 L206 58" />
        <path className="la lt" d="M92 100 L180 68" />
      </g>
    </>
  ),

  /* ── Pixel Hunt: one tile is off; a magnifier finds it ──────────────────── */
  pixel: (id) => (
    <>
      <Bg floor={null} />
      <defs><clipPath id={id("lens")}><circle cx="210" cy="104" r="34" /></clipPath></defs>
      <g className="part">
        <rect className="shadow" x="34" y="20" width="236" height="170" rx="8" />
        <rect className="p" x="30" y="16" width="236" height="170" rx="8" />
        {Array.from({ length: 7 }, (_, r) =>
          Array.from({ length: 10 }, (_, c) => (
            <rect key={`${r}-${c}`} className={`n ${r === 3 && c === 7 ? "a1" : "a"}`} x={40 + c * 22} y={26 + r * 22} width="19" height="19" rx="3" style={{ opacity: r === 3 && c === 7 ? 1 : 0.92 }} />
          )),
        )}
      </g>
      <g className="part" style={d(0.2)}>
        <g clipPath={`url(#${id("lens")})`}>
          <rect className="a n" x="150" y="60" width="120" height="100" />
          {Array.from({ length: 4 }, (_, r) => Array.from({ length: 4 }, (_, c) => (
            <rect key={`${r}${c}`} className={`n ${r === 1 && c === 2 ? "a1" : "a"}`} x={163 + (c - 1) * 34} y={57 + r * 34} width="30" height="30" rx="5" />
          )))}
        </g>
        <circle className="hl" cx="198" cy="92" r="12" opacity="0.35" />
        <circle className="lw" cx="210" cy="104" r="34" style={{ strokeWidth: 6, stroke: "var(--art-ink)" }} />
        <path className="k n" d="M234 130 l38 40 q4 4 -1 9 q-5 5 -9 1 l-38 -40z" style={F("var(--art-ink)")} />
        <path className="g3 n" d="M234 130 l8 8 l-6 6 l-8 -8z" />
      </g>
    </>
  ),

  /* ── Raindrop Race: drops racing down a window at night ─────────────────── */
  rain: (id) => {
    const r = rng(3);
    return (
      <>
        <rect className="n" x="-40" y="-40" width="400" height="300" style={F("#1b2230")} />
        {Array.from({ length: 18 }, (_, i) => (
          <circle key={i} className="n" cx={r() * 320} cy={110 + r() * 90} r={6 + r() * 16} style={F(["#f2c76b", "#e98a5a", "#9fb7e6", "#fbe6b0"][i % 4], { opacity: 0.18 + r() * 0.2 })} />
        ))}
        <defs><clipPath id={id("glass")}><rect x="40" y="16" width="240" height="176" /></clipPath></defs>
        <g clipPath={`url(#${id("glass")})`}>
          <path className="n" d="M40 16 L120 16 L40 120 Z" style={F("#fff", { opacity: 0.05 })} />
          {[[78, 70, "A"], [118, 112, "B"], [160, 52, "C"], [202, 132, "D"], [242, 88, "E"]].map(([x, y, n], i) => (
            <g key={i} className="part" style={d(0.1 + i * 0.06)}>
              <path className="n" d={`M${x} 16 C${Number(x) - 2} ${Number(y) / 2} ${Number(x) + 2} ${Number(y) - 20} ${x} ${Number(y) - 8}`} style={{ fill: "none", stroke: "#cfe0ff", strokeWidth: 2.2, opacity: 0.35 }} />
              <path className={`n ${i === 2 ? "a" : ""}`} d={`M${x} ${Number(y) - 12} C${Number(x) - 9} ${Number(y)}, ${Number(x) - 9} ${Number(y) + 10}, ${x} ${Number(y) + 10} C${Number(x) + 9} ${Number(y) + 10}, ${Number(x) + 9} ${Number(y)}, ${x} ${Number(y) - 12} Z`} style={i === 2 ? undefined : F("#bcd3f7", { opacity: 0.85 })} />
              <ellipse className="hl" cx={Number(x) - 3} cy={Number(y) + 1} rx="1.6" ry="3" />
              <text x={x} y={Number(y) - 18} textAnchor="middle" style={F("#cfd8ea")}>{n}</text>
            </g>
          ))}
          {Array.from({ length: 30 }, (_, i) => (
            <circle key={i} className="n" cx={44 + r() * 232} cy={20 + r() * 160} r={0.8 + r() * 1.6} style={F("#cfe0ff", { opacity: 0.45 })} />
          ))}
        </g>
        <g className="part" style={d(0.4)}>
          {Array.from({ length: 24 }, (_, i) => <rect key={i} className="n" x={40 + i * 10} y={i % 2 ? 168 : 172} width="10" height="4" style={F(i % 2 ? "#e9edf5" : "#2a3242")} />)}
        </g>
        <rect className="n" x="34" y="10" width="252" height="188" rx="3" style={{ fill: "none", stroke: "#e9e4da", strokeWidth: 10 }} />
        <path className="n" d="M160 12 V196" style={{ stroke: "#e9e4da", strokeWidth: 6 }} />
        <rect className="n" x="24" y="196" width="272" height="12" rx="2" style={F("#f4efe6")} />
      </>
    );
  },

  /* ═════════ planned games ═════════ */

  /* Straight Line: ruler, pencil, and a not-quite-straight line */
  line: () => (
    <>
      <Bg floor={null} />
      <g className="part">
        <rect className="shadow" x="34" y="34" width="250" height="160" rx="3" transform="rotate(-3 160 112)" />
        <rect className="p" x="30" y="28" width="250" height="160" rx="3" transform="rotate(-3 160 112)" />
        <path className="dash lg" d="M52 108 L262 98" />
        <path className="la lw" d="M52 108 C90 100 110 114 150 104 S220 98 262 100" style={{ strokeWidth: 2.6 }} />
      </g>
      <g className="part" style={d(0.15)}>
        <rect className="n" x="40" y="132" width="230" height="30" rx="3" style={F("#e8c773")} transform="rotate(-3 155 147)" />
        <rect className="shade n" x="40" y="132" width="230" height="30" rx="3" opacity="0.25" transform="rotate(-3 155 147)" />
        <g transform="rotate(-3 155 147)">
          {Array.from({ length: 45 }, (_, i) => <path key={i} className="lt" d={`M${46 + i * 5} 132 v${i % 10 === 0 ? 11 : i % 5 === 0 ? 8 : 5}`} />)}
          <rect className="lt" x="40" y="132" width="230" height="30" rx="3" />
        </g>
      </g>
      <g className="part" style={d(0.3)}>
        <g transform="translate(82 30) rotate(-48 180 70)">
          <path className="n" d="M200 62 h62 v16 h-62z" style={F("#f2b84b")} />
          <path className="n" d="M200 70 h62 v8 h-62z" style={F("#d99a2e")} />
          <rect className="g3" x="262" y="62" width="10" height="16" />
          <rect className="a1" x="272" y="62" width="12" height="16" rx="3" />
          <path className="n" d="M200 62 l-20 8 l20 8z" style={F("#f1dcc0")} />
          <path className="k n" d="M186 67.6 l-6 2.4 l6 2.4z" />
          <path className="lt" d="M200 62 h62 v16 h-62z M200 62 l-20 8 l20 8" />
        </g>
      </g>
    </>
  ),

  /* Stack It: a wobbling tower of household things */
  stack: () => (
    <>
      <Bg floor={184} />
      <g transform="translate(160 186) scale(1.45) translate(-160 -186)">
      <Shadow cx={160} cy={188} rx={70} ry={7} />
      <g className="part">
        <rect className="g3" x="96" y="160" width="128" height="26" rx="3" />
        <rect className="g2" x="96" y="160" width="128" height="6" rx="2" />
        <path className="lt lg" d="M104 172 h112 M104 178 h112" />
      </g>
      <g className="part sway" style={d(0.1)}>
        <rect className="a" x="112" y="134" width="100" height="26" rx="2" />
        <rect className="p" x="206" y="137" width="8" height="20" />
        <path className="lt" d="M206 140 h8 M206 146 h8 M206 152 h8" />
        <path className="a1 n" d="M118 140 h40 v4 h-40z" />
        <g transform="rotate(4 160 116)">
          <path className="p" d="M138 100 h44 l-4 34 h-36z" />
          <path className="lt" d="M182 106 q14 2 12 14 q-2 10 -14 8" />
          <rect className="a2 n" x="140" y="112" width="40" height="6" />
          <path className="lt" d="M138 100 h44" />
        </g>
        <g transform="rotate(-6 160 84)">
          <path className="n" d="M146 82 a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0" style={F("#d94b3d")} />
          <circle className="sph n" cx="160" cy="82" r="14" />
          <path className="lw" d="M160 68 q2 -8 6 -10" style={S("#6b4a2b")} />
          <path className="n" d="M166 62 q10 -6 14 2 q-8 4 -14 -2z" style={F("#5c9a4a")} />
        </g>
      </g>
      </g>
      <path className="la lt" d="M84 120 q-8 -10 0 -20 M236 110 q8 -10 0 -20" />
    </>
  ),

  /* Echo: tap pads and a rhythm waveform */
  beat: () => (
    <>
      <Bg floor={null} />
      <g className="part">
        {Array.from({ length: 28 }, (_, i) => {
          const h = [8, 30, 12, 6, 34, 10, 6, 28, 8, 6, 36, 12, 8, 6][i % 14];
          return <rect key={i} className={`n ${h > 20 ? "a" : "g3"}`} x={34 + i * 9} y={52 - h / 2} width="5" height={h} rx="2.5" />;
        })}
      </g>
      <g className="part" style={d(0.15)}>
        <rect className="shadow" x="78" y="90" width="170" height="112" rx="12" />
        <rect className="k" x="74" y="84" width="172" height="112" rx="12" />
        {[0, 1, 2, 3].map((i) => {
          const x = 86 + (i % 2) * 78, y = 94 + Math.floor(i / 2) * 50;
          const on = i === 1;
          return (
            <g key={i}>
              {on && <rect className="a n" x={x - 4} y={y - 4} width="74" height="46" rx="10" opacity="0.35" />}
              <rect className={on ? "a" : "g3"} x={x} y={y} width="66" height="38" rx="7" />
              <rect className="sheen n" x={x} y={y} width="66" height="38" rx="7" opacity="0.6" />
            </g>
          );
        })}
      </g>
      <g className="part" style={d(0.3)}>
        <path className="la lw" d="M250 100 q14 14 0 28 M260 92 q24 22 0 44" />
        <path className="la lw" d="M70 100 q-14 14 0 28 M60 92 q-24 22 0 44" />
      </g>
    </>
  ),

  /* Balance: a broom upright on a fingertip */
  pole: () => (
    <>
      <Bg floor={190} />
      <g className="part sway">
       <g transform="translate(0 17.6) scale(1 0.9)">
        <path className="n" d="M160 176 L172 30" style={{ stroke: "#b07a45", strokeWidth: 6, strokeLinecap: "round" }} />
        <path className="lt" d="M157 176 L169 30 M163 176 L175 30" />
        <path className="n" d="M150 34 h44 l10 -36 h-64z" style={F("#e6c46a")} transform="rotate(5 172 20)" />
        <path className="lt" d="M150 34 h44 l10 -36 h-64z M156 30 l-4 -30 M166 30 l-1 -30 M176 30 l2 -30 M186 30 l5 -30" transform="rotate(5 172 20)" />
        <rect className="a" x="146" y="28" width="52" height="10" rx="3" transform="rotate(5 172 33)" />
       </g>
      </g>
      <g className="part" style={d(0.15)}>
        <path className="p" d="M146 230 V184 q0 -12 14 -12 q14 0 14 12 V230 Z" />
        <path className="shade n" d="M146 230 V184 q0 -12 14 -12 q14 0 14 12 V230 Z" opacity="0.5" />
        <path className="g1" d="M151 184 q9 -8 18 0 v6 q-9 -4 -18 0z" />
      </g>
      <path className="la lt dash" d="M120 60 q-30 30 0 70 M220 60 q30 30 0 70" />
      <text x="300" y="30" textAnchor="end">0:03</text>
    </>
  ),

  /* Mix to Match: three paints and a target swatch */
  mix: () => (
    <>
      <Bg floor={178} />
      <g className="part">
        <Shadow cx={120} cy={186} rx={96} ry={8} />
        <path className="p" d="M30 150 C30 110 80 96 130 104 C190 112 214 140 196 164 C186 178 150 170 138 180 C110 196 30 190 30 150Z" />
        <circle className="g1" cx="168" cy="150" r="10" />
        {[["#2fb3c9", 70, 130], ["#d6418e", 100, 120], ["#f2c230", 130, 128]].map(([c, x, y], i) => (
          <g key={i}>
            <ellipse className="n" cx={Number(x)} cy={Number(y)} rx="15" ry="10" style={F(String(c))} />
            <ellipse className="hl" cx={Number(x) - 5} cy={Number(y) - 3} rx="5" ry="2" />
          </g>
        ))}
        <path className="a n" d="M82 158 c14 -10 40 -8 46 4 c4 10 -14 16 -30 14 c-16 -2 -26 -10 -16 -18z" />
        <path className="hl" d="M92 158 q12 -6 22 -2" opacity="0.6" />
      </g>
      <g className="part" style={d(0.15)}>
        <path className="n" d="M90 70 L150 160" style={{ stroke: "#8b5a35", strokeWidth: 5, strokeLinecap: "round" }} />
        <rect className="g3" x="83" y="58" width="12" height="16" rx="2" transform="rotate(-34 89 66)" />
        <path className="a n" d="M146 154 l10 14 q-8 4 -14 -2z" />
      </g>
      <g className="part" style={d(0.3)}>
        <rect className="shadow" x="226" y="34" width="72" height="104" rx="4" />
        <rect className="p" x="222" y="28" width="72" height="104" rx="4" />
        <rect className="a n" x="230" y="36" width="56" height="62" rx="2" />
        <text x="258" y="114" textAnchor="middle" className="tk">{tx("TARGET", "HEDEF")}</text>
        <rect className="g2 n" x="232" y="120" width="52" height="4" rx="2" />
      </g>
    </>
  ),

  /* Ant Trail: ants marching home along a dotted path */
  ants: () => {
    const ant = (x: number, y: number, rot: number, k: number) => (
      <g key={k} transform={`translate(${x} ${y}) rotate(${rot})`}>
        <path className="lt" d="M-2 0 l-3 -5 M-2 0 l-3 5 M1 0 l0 -6 M1 0 l0 6 M4 0 l3 -5 M4 0 l3 5" />
        <ellipse className="k n" cx="-5" cy="0" rx="4" ry="3" />
        <ellipse className="k n" cx="1" cy="0" rx="2.4" ry="2" />
        <circle className="k n" cx="6" cy="0" r="2.6" />
        <path className="lt" d="M8 -1 l4 -4 M8 1 l4 4" />
      </g>
    );
    return (
      <>
        <rect className="n" x="-40" y="-40" width="400" height="300" style={F("#e9dcc0")} />
        {Array.from({ length: 40 }, (_, i) => { const r = rng(i + 9); return <circle key={i} className="n" cx={r() * 320} cy={r() * 220} r={0.8 + r() * 1.6} style={F("#c9b48c")} />; })}
        <g className="part">
          <path className="n" d="M200 190 C210 140 250 120 300 130 L330 230 H190 Z" style={F("#b98c55")} />
          <path className="shade n" d="M200 190 C210 140 250 120 300 130 L330 230 H190 Z" opacity="0.4" />
          <ellipse className="k n" cx="262" cy="162" rx="12" ry="7" />
        </g>
        <g className="part" style={d(0.1)}>
          <path className="n" d="M30 40 C40 90 120 70 140 120 S220 170 256 160" style={{ fill: "none", stroke: "#8a6a3f", strokeWidth: 1.4, strokeDasharray: "2 5" }} />
          {[[44, 60, 70], [74, 80, 20], [108, 84, 30], [134, 108, 70], [160, 136, 40], [192, 152, 20], [224, 160, 0]].map(([x, y, r2], i) => ant(x, y, r2, i))}
        </g>
        <g className="part" style={d(0.25)}>
          {[[96, 130], [150, 64], [200, 110]].map(([x, y], i) => (
            <path key={i} className="n" d={`M${x} ${y} l6 -3 l5 4 l-2 6 l-7 1z`} style={F("#f3e6c4", { stroke: "#a3895c", strokeWidth: 0.8 })} />
          ))}
          <path className="a" d="M40 160 C30 130 60 110 90 116 C88 146 66 164 40 160Z" />
          <path className="lt" d="M42 158 C56 144 70 130 88 118" style={S("var(--ac-d)")} />
        </g>
      </>
    );
  },

  /* Shadow Match: an odd object under a spotlight, its shadow on the wall */
  shadow: () => (
    <>
      <Bg floor={170} tone="g2" />
      <path className="n" d="M300 -10 L60 40 L60 170 L300 200Z" style={F("#fff", { opacity: 0.28 })} />
      <g className="part">
        <path className="g4 n" d="M78 54 l26 -20 l26 20 v18 l18 0 v40 h-88 v-40 h18z" opacity="0.6" />
        <path className="dash la" d="M76 52 l28 -22 l28 22 v18 l18 0 v44 h-92 v-44 h18z" />
      </g>
      <g className="part" style={d(0.15)}>
        <Shadow cx={200} cy={170} rx={40} ry={6} />
        <rect className="g3" x="188" y="150" width="24" height="20" />
        <g className="spin-slow">
          <path className="a" d="M176 112 l24 -14 l24 14 l-24 14z" />
          <path className="ad" d="M176 112 v20 l24 14 v-20z" />
          <path className="a1" d="M224 112 v20 l-24 14 v-20z" />
          <path className="a1" d="M192 98 l8 -12 l8 12" />
        </g>
      </g>
      <g className="part" style={d(0.3)}>
        <path className="k n" d="M276 8 l24 -10 l14 26 l-24 10z" style={F("var(--art-ink)")} />
        <ellipse className="n" cx="292" cy="30" rx="8" ry="5" style={F("#fff6cc")} transform="rotate(-24 292 30)" />
      </g>
    </>
  ),

  /* Untangle: dots and crossing lines */
  knot: () => {
    const P = [[60, 50], [250, 40], [280, 150], [70, 170], [160, 30], [150, 190], [110, 100], [210, 110]];
    const E = [[0, 2], [1, 3], [4, 5], [6, 1], [7, 3], [0, 7], [2, 4], [5, 6]];
    return (
      <>
        <Bg floor={null} />
        <g className="part">
          {E.map(([a, b], i) => <path key={i} className={i % 3 === 0 ? "la lw" : "lw"} d={`M${P[a][0]} ${P[a][1]} L${P[b][0]} ${P[b][1]}`} />)}
        </g>
        <g className="part" style={d(0.15)}>
          {P.map(([x, y], i) => (
            <g key={i}>
              <circle className="shadow" cx={x + 1} cy={y + 3} r="9" />
              <circle className={i === 7 ? "a" : "p"} cx={x} cy={y} r="9" style={{ strokeWidth: 2 }} />
              <circle className="hl" cx={x - 3} cy={y - 3} r="2.4" />
            </g>
          ))}
        </g>
        <g className="part" style={d(0.3)}>
          <path className="p" d="M218 120 l0 26 l7 -6 l5 11 l5 -2 l-5 -11 l9 0 z" style={{ strokeWidth: 1.6 }} />
        </g>
      </>
    );
  },

  /* Green Light: a crossroads from above */
  traffic: () => {
    const car = (x: number, y: number, rot: number, c: string, k: number) => (
      <g key={k} transform={`translate(${x} ${y}) rotate(${rot})`}>
        <rect className="shadow" x="-11" y="-18" width="24" height="40" rx="6" />
        <rect className={`${c}`} x="-12" y="-20" width="24" height="40" rx="6" />
        <rect className="n" x="-9" y="-12" width="18" height="8" rx="2" style={F("#1b2230", { opacity: 0.8 })} />
        <rect className="n" x="-9" y="8" width="18" height="6" rx="2" style={F("#1b2230", { opacity: 0.6 })} />
        <rect className="hl" x="-8" y="-3" width="16" height="9" rx="2" opacity="0.25" />
      </g>
    );
    return (
      <>
        <rect className="n" x="-40" y="-40" width="400" height="300" style={F("#9cc08a")} />
        <rect className="n" x="-40" y="76" width="400" height="68" style={F("#5d636e")} />
        <rect className="n" x="126" y="-40" width="68" height="300" style={F("#5d636e")} />
        <path className="n" d="M-40 110 H120 M200 110 H360 M160 -40 V70 M160 150 V260" style={{ stroke: "#f2f2f2", strokeWidth: 2, strokeDasharray: "10 8" }} />
        {Array.from({ length: 7 }, (_, i) => <rect key={i} className="n" x={130 + i * 9} y="148" width="5" height="16" style={F("#f2f2f2")} />)}
        {Array.from({ length: 7 }, (_, i) => <rect key={i} className="n" x="106" y={80 + i * 9} width="16" height="5" style={F("#f2f2f2")} />)}
        <g className="part">
          {car(146, 40, 0, "a", 0)}
          {car(60, 126, 90, "g1", 1)}
          {car(250, 94, -90, "a1", 2)}
          {car(176, 190, 180, "g3", 3)}
        </g>
        <g className="part" style={d(0.2)}>
          <rect className="k" x="214" y="12" width="22" height="56" rx="5" />
          <circle className="n" cx="225" cy="24" r="6" style={F("#4a2020")} />
          <circle className="n" cx="225" cy="40" r="6" style={F("#4a3a18")} />
          <circle className="n blink" cx="225" cy="56" r="6" style={F("#4be07a")} />
          <circle className="n" cx="225" cy="56" r="11" style={F("#4be07a", { opacity: 0.2 })} />
        </g>
      </>
    );
  },

  /* Low to High: piano keys and rising tones */
  tones: () => (
    <>
      <Bg floor={null} />
      <g className="part">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <g key={i}>
            <rect className={i === 5 ? "a" : i % 2 ? "a1" : "a2"} x={48 + i * 38} y={104 - i * 14} width="28" height={14 + i * 14} rx="4" />
            <rect className="sheen n" x={48 + i * 38} y={104 - i * 14} width="28" height={14 + i * 14} rx="4" opacity="0.5" />
            <text x={62 + i * 38} y={98 - i * 14} textAnchor="middle" className="tk">{i + 1}</text>
          </g>
        ))}
      </g>
      <g className="part" style={d(0.15)}>
        <rect className="shadow" x="24" y="138" width="276" height="76" rx="4" />
        {Array.from({ length: 12 }, (_, i) => <rect key={i} className="p" x={20 + i * 23} y="132" width="23" height="76" rx="3" />)}
        {[0, 1, 3, 4, 5, 7, 8, 10].map((i) => (
          <rect key={i} className="k" x={36 + i * 23} y="132" width="14" height="46" rx="2" />
        ))}
        <rect className="a2 n" x="112" y="133" width="22" height="74" rx="2" opacity="0.7" />
      </g>
      <g className="part" style={d(0.3)}>
        <path className="k n" d="M262 30 v26" style={{ stroke: "var(--art-ink)", strokeWidth: 2 }} />
        <ellipse className="k n" cx="256" cy="57" rx="7" ry="5" transform="rotate(-20 256 57)" />
        <path className="k n" d="M262 30 q10 4 12 14" style={{ stroke: "var(--art-ink)", strokeWidth: 2, fill: "none" }} />
      </g>
    </>
  ),

  /* Bubble Wrap: rows of bubbles, a few popped */
  bubbles: () => {
    const popped = new Set([7, 18, 19, 31]);
    return (
      <>
        <Bg floor={null} />
        <g className="part">
          <rect className="shadow" x="26" y="20" width="276" height="184" rx="6" transform="rotate(-4 160 110)" />
          <g transform="rotate(-4 160 110)">
            <rect className="n" x="22" y="14" width="276" height="184" rx="6" style={F("#eef4f8", { opacity: 0.9 })} />
            {Array.from({ length: 5 }, (_, r) => Array.from({ length: 8 }, (_, c) => {
              const i = r * 8 + c, x = 46 + c * 33 + (r % 2) * 16, y = 40 + r * 34;
              if (x > 286) return null;
              return popped.has(i) ? (
                <path key={i} className="lg lt" d={`M${x - 11} ${y} l5 -4 l4 5 l5 -6 l4 4 l5 -2`} />
              ) : (
                <g key={i}>
                  <circle className="n" cx={x} cy={y} r="13" style={F("#d3e4ef")} />
                  <circle className="sph n" cx={x} cy={y} r="13" opacity="0.55" />
                  <circle className="lt lg" cx={x} cy={y} r="13" />
                  <ellipse className="hl" cx={x - 4} cy={y - 5} rx="4" ry="2.6" />
                </g>
              );
            }))}
          </g>
        </g>
        <g className="part" style={d(0.25)}>
          <path className="la lw" d="M114 70 l-6 -8 M126 64 l2 -10 M136 72 l8 -6" />
          <text x="130" y="48" textAnchor="middle" className="hand acc">pop</text>
        </g>
      </>
    );
  },

  /* Pour the Tea: a tulip glass, saucer and teapot */
  tea: (id) => (
    <>
      <Bg floor={176} />
      <defs><clipPath id={id("glass")}><path d="M128 74 C126 104 142 112 140 132 C138 152 128 160 132 176 H188 C192 160 182 152 180 132 C178 112 194 104 192 74 Z" /></clipPath></defs>
      <g className="part">
        <ellipse className="shadow" cx="160" cy="184" rx="66" ry="8" />
        <ellipse className="n" cx="160" cy="178" rx="62" ry="10" style={F("#c43c3c")} />
        <ellipse className="n" cx="160" cy="175" rx="54" ry="7" style={F("#e05a52")} />
        <ellipse className="lt" cx="160" cy="178" rx="62" ry="10" />
        <path className="n" d="M98 178 a62 10 0 0 0 124 0" style={{ fill: "none", stroke: "#fff", strokeWidth: 1.4, strokeDasharray: "2 4", opacity: 0.7 }} />
      </g>
      <g className="part" style={d(0.1)}>
        <g clipPath={`url(#${id("glass")})`}>
          <rect className="n" x="120" y="88" width="80" height="90" style={F("#a8321e")} />
          <rect className="n" x="120" y="88" width="80" height="6" style={F("#c9552f")} />
          <rect className="n" x="120" y="150" width="80" height="30" style={F("#7e1f12", { opacity: 0.6 })} />
          <path className="n" d="M132 76 C130 104 146 112 144 132" style={{ fill: "none", stroke: "#fff", strokeWidth: 4, opacity: 0.45 }} />
        </g>
        <path className="lt" d="M128 74 C126 104 142 112 140 132 C138 152 128 160 132 176 H188 C192 160 182 152 180 132 C178 112 194 104 192 74 Z" />
        <ellipse className="lt" cx="160" cy="74" rx="32" ry="4" />
        <path className="la dash lt" d="M122 86 H198" />
        <path className="n" d="M188 70 L214 22" style={{ stroke: "#c0c4c8", strokeWidth: 3, strokeLinecap: "round" }} />
        <ellipse className="n" cx="214" cy="20" rx="4" ry="3" style={F("#c0c4c8")} />
      </g>
      <g className="part" style={d(0.25)}>
        <rect className="p" x="238" y="160" width="16" height="16" rx="2" />
        <rect className="p" x="250" y="152" width="16" height="16" rx="2" transform="rotate(12 258 160)" />
        <path className="lg lt drift" d="M150 66 q-8 -10 0 -20 q8 -10 0 -20 M168 64 q-8 -10 0 -20 q8 -10 0 -20" />
      </g>
      <text x="300" y="28" textAnchor="end">{tx("STEEPED RIGHT", "TAVŞAN KANI")}</text>
    </>
  ),

  /* Feed the Gulls: a ferry rail, a gull and a flying simit */
  gull: () => (
    <>
      <rect className="a3 n" x="-40" y="-40" width="400" height="300" />
      <rect className="n" x="-40" y="120" width="400" height="140" style={F("#3f78a8")} />
      {Array.from({ length: 8 }, (_, i) => <path key={i} className="n" d={`M${-10 + i * 46} ${136 + (i % 3) * 14} q10 -5 20 0 q10 5 20 0`} style={{ fill: "none", stroke: "#a9cbe6", strokeWidth: 1.4 }} />)}
      <path className="n" d="M-40 120 H360" style={{ stroke: "#2b5a82", strokeWidth: 1 }} />
      <path className="n" d="M230 118 l10 -14 h30 l4 -8 h12 l2 8 h20 l6 14z" style={F("#6c7f8f")} />
      <g className="part">
        <rect className="n" x="-40" y="172" width="400" height="60" style={F("#f2efe8")} />
        <path className="lw" d="M-40 160 H360" style={S("#e9e4da", { strokeWidth: 5 })} />
        {Array.from({ length: 10 }, (_, i) => <path key={i} className="n" d={`M${i * 36} 160 V172`} style={{ stroke: "#e9e4da", strokeWidth: 4 }} />)}
        <path className="lt" d="M-40 157 H360 M-40 163 H360" />
      </g>
      <g className="part bob" style={d(0.15)}>
        <path className="p" d="M150 70 C130 50 104 48 82 58 C104 60 124 70 138 82 Z" />
        <path className="p" d="M170 70 C190 44 220 38 246 46 C222 52 200 66 182 82 Z" />
        <path className="k n" d="M82 58 C92 56 100 56 106 58 L100 62 Z M246 46 C236 46 228 48 222 50 L228 54 Z" />
        <ellipse className="p" cx="160" cy="80" rx="24" ry="11" />
        <circle className="p" cx="182" cy="72" r="8" />
        <circle className="k n" cx="184" cy="70" r="1.6" />
        <path className="n" d="M189 72 l10 2 l-10 3z" style={F("#f2b840")} />
        <path className="g2" d="M136 80 l-12 -4 l4 8 z" />
      </g>
      <g className="part" style={d(0.3)}>
        <circle className="n" cx="232" cy="96" r="13" style={F("#c98a3e")} />
        <circle className="n" cx="232" cy="96" r="5" style={F("var(--bg-a3)")} />
        <circle className="lt" cx="232" cy="96" r="13" />
        <circle className="lt" cx="232" cy="96" r="5" />
        {Array.from({ length: 12 }, (_, i) => { const a = i * 0.52; return <ellipse key={i} className="n" cx={232 + Math.cos(a) * 9} cy={96 + Math.sin(a) * 9} rx="1.2" ry="0.7" transform={`rotate(${a * 57} ${232 + Math.cos(a) * 9} ${96 + Math.sin(a) * 9})`} style={F("#f6e6c0")} />; })}
        <path className="lg lt dash" d="M222 108 q-30 30 -60 40" />
      </g>
    </>
  ),

  /* Parallel Park: two parked cars and a gap */
  park: () => {
    const car = (x: number, y: number, rot: number, c: string, k: number) => (
      <g key={k} transform={`translate(${x} ${y}) rotate(${rot})`}>
        <rect className="shadow" x="-30" y="-13" width="64" height="30" rx="8" />
        <rect className={c} x="-32" y="-15" width="64" height="30" rx="8" />
        <rect className="n" x="-14" y="-12" width="10" height="24" rx="2" style={F("#1b2230", { opacity: 0.75 })} />
        <rect className="n" x="14" y="-12" width="8" height="24" rx="2" style={F("#1b2230", { opacity: 0.55 })} />
        <rect className="hl" x="-4" y="-11" width="18" height="22" rx="2" opacity="0.2" />
        <rect className="n" x="29" y="-12" width="3" height="6" rx="1" style={F("#fff6c8")} />
        <rect className="n" x="29" y="6" width="3" height="6" rx="1" style={F("#fff6c8")} />
      </g>
    );
    return (
      <>
        <rect className="n" x="-40" y="-40" width="400" height="300" style={F("#5d636e")} />
        <rect className="n" x="-40" y="-40" width="400" height="80" style={F("#c9c6bd")} />
        <path className="n" d="M-40 40 H360" style={{ stroke: "#eeeae0", strokeWidth: 6 }} />
        <path className="n" d="M-40 150 H360" style={{ stroke: "#f2f2f2", strokeWidth: 2, strokeDasharray: "14 10" }} />
        {[0, 1, 2, 3, 4].map((i) => <path key={i} className="n" d={`M${-10 + i * 90} 44 v40`} style={{ stroke: "#f2f2f2", strokeWidth: 1.6 }} />)}
        <g className="part">
          {car(36, 64, 0, "g1", 0)}
          {car(278, 64, 0, "g3", 1)}
          <rect className="la dash" x="120" y="47" width="86" height="36" rx="4" />
        </g>
        <g className="part" style={d(0.2)}>
          {car(176, 116, -24, "a", 2)}
          <path className="la lt dash" d="M218 140 C190 124 150 90 140 64" />
        </g>
      </>
    );
  },

  /* Close Up: a zipper seen through a loupe */
  zoom: (id) => (
    <>
      <Bg floor={null} tone="g1" />
      <defs><clipPath id={id("loupe")}><circle cx="150" cy="104" r="70" /></clipPath></defs>
      <g className="part">
        <circle className="shadow" cx="154" cy="110" r="74" />
        <g clipPath={`url(#${id("loupe")})`}>
          <rect className="a2 n" x="60" y="20" width="190" height="170" />
          {Array.from({ length: 12 }, (_, i) => <path key={i} className="n" d={`M60 ${22 + i * 14} H250`} style={{ stroke: "var(--ac)", strokeWidth: 0.8, opacity: 0.35 }} />)}
          {Array.from({ length: 10 }, (_, i) => (
            <g key={i}>
              <rect className="g3" x={i % 2 ? 150 : 122} y={26 + i * 16} width="30" height="12" rx="3" />
              <rect className="sheen n" x={i % 2 ? 150 : 122} y={26 + i * 16} width="30" height="12" rx="3" />
            </g>
          ))}
        </g>
        <circle className="hl" cx="118" cy="70" r="20" opacity="0.18" />
        <circle className="n" cx="150" cy="104" r="70" style={{ fill: "none", stroke: "var(--art-ink)", strokeWidth: 9 }} />
        <circle className="n" cx="150" cy="104" r="75" style={{ fill: "none", stroke: "var(--ac)", strokeWidth: 2 }} />
      </g>
      <g className="part" style={d(0.2)}>
        <rect className="p" x="238" y="22" width="56" height="34" rx="4" transform="rotate(8 266 39)" />
        <text x="266" y="45" textAnchor="middle" transform="rotate(8 266 39)" className="big">?</text>
      </g>
    </>
  ),

  /* Skip a Stone: ripples across a lake at dusk */
  skip: () => (
    <>
      <rect className="n" x="-40" y="-40" width="400" height="300" style={F("#f4c9a0")} />
      <circle className="n" cx="240" cy="78" r="26" style={F("#fbe3b8")} />
      <path className="n" d="M-40 96 C40 70 90 86 150 82 C210 78 260 70 360 92 V110 H-40Z" style={F("#7c8a9a")} />
      <rect className="n" x="-40" y="100" width="400" height="160" style={F("#4f7fa3")} />
      <path className="n" d="M220 104 h40 M226 112 h28 M234 120 h12" style={{ stroke: "#fbe3b8", strokeWidth: 2, opacity: 0.6 }} />
      <g className="part">
        <path className="dash n" d="M20 200 Q60 150 90 176 Q120 130 160 150 Q190 120 220 134 Q240 116 262 122" style={{ fill: "none", stroke: "#fff", strokeWidth: 1.4, strokeDasharray: "3 5" }} />
        {[[90, 176, 30], [160, 150, 22], [220, 134, 15], [262, 122, 9]].map(([x, y, rr], i) => (
          <g key={i}>
            <ellipse className="n" cx={x} cy={y} rx={rr} ry={rr * 0.24} style={{ fill: "none", stroke: "#e8f2fa", strokeWidth: 1.6 }} />
            <ellipse className="n" cx={x} cy={y} rx={rr * 0.6} ry={rr * 0.14} style={{ fill: "none", stroke: "#e8f2fa", strokeWidth: 1.2, opacity: 0.7 }} />
            <text x={x} y={y + 18} textAnchor="middle" style={F("#e8f2fa")}>{i + 1}</text>
          </g>
        ))}
      </g>
      <g className="part" style={d(0.2)}>
        <ellipse className="n" cx="276" cy="112" rx="9" ry="4" style={F("#8b8f94")} transform="rotate(-10 276 112)" />
        <ellipse className="hl" cx="273" cy="110" rx="3" ry="1.2" />
        <path className="n" d="M266 118 l-4 6 M272 120 l0 6 M280 119 l4 5" style={{ stroke: "#fff", strokeWidth: 1.2 }} />
      </g>
    </>
  ),

  /* Dominoes: a curving line, the first few falling */
  domino: () => (
    <>
      <Bg floor={150} />
      <g className="part">
        {Array.from({ length: 9 }, (_, i) => {
          const x = 48 + i * 28, y = 146 - Math.sin(i * 0.5) * 18;
          const tilt = i < 3 ? 70 - i * 22 : 0;
          return (
            <g key={i} transform={`rotate(${tilt} ${x + 9} ${y})`}>
              <ellipse className="shadow" cx={x + 9} cy={y + 1} rx="12" ry="3" />
              <rect className={i === 3 ? "a" : "k"} x={x} y={y - 52} width="18" height="52" rx="3" />
              <rect className="sheen n" x={x} y={y - 52} width="18" height="52" rx="3" opacity="0.35" />
              <path className="n" d={`M${x + 3} ${y - 26} h12`} style={{ stroke: "#fff", strokeWidth: 1, opacity: 0.6 }} />
              {[[5, 8], [13, 16], [9, 36], [5, 44], [13, 44]].map(([px, py], k) => <circle key={k} className="n" cx={x + px} cy={y - 52 + py} r="1.8" style={F("#fff")} />)}
            </g>
          );
        })}
      </g>
      <path className="la lw" d="M30 66 q16 -14 32 -4" />
      <path className="la n" d="M58 56 l6 6 l-8 3z" style={F("var(--ac)")} />
    </>
  ),

  /* Odd Sock: a laundry basket with one sock that has no pair */
  sock: () => {
    const sock = (x: number, y: number, rot: number, c: string, stripe: string, k: number) => (
      <g key={k} transform={`translate(${x} ${y}) rotate(${rot})`}>
        <path className="n" d="M-8 -26 h16 v26 q0 6 6 8 l8 3 q8 4 4 12 q-3 6 -12 3 l-16 -6 q-8 -3 -8 -12z" style={F(c)} />
        <path className="n" d="M-8 -26 h16 v6 h-16z M-8 -14 h16 v4 h-16z" style={F(stripe)} />
        <path className="lt" d="M-8 -26 h16 v26 q0 6 6 8 l8 3 q8 4 4 12 q-3 6 -12 3 l-16 -6 q-8 -3 -8 -12z" />
      </g>
    );
    return (
      <>
        <Bg floor={180} />
        <g className="part">
          <Shadow cx={150} cy={186} rx={90} ry={8} />
          <path className="n" d="M64 96 H236 L222 184 H78 Z" style={F("#d9b98c")} />
          {Array.from({ length: 6 }, (_, i) => <path key={i} className="n" d={`M${66 + i * 1.6} ${108 + i * 13} H${234 - i * 1.6}`} style={{ stroke: "#b08f60", strokeWidth: 2 }} />)}
          {Array.from({ length: 12 }, (_, i) => <path key={i} className="n" d={`M${76 + i * 14} 100 L${82 + i * 12.4} 182`} style={{ stroke: "#c4a272", strokeWidth: 1.2 }} />)}
          <path className="lt" d="M64 96 H236 L222 184 H78 Z" />
          <rect className="n" x="58" y="90" width="184" height="10" rx="5" style={F("#c4a272")} />
        </g>
        <g className="part" style={d(0.15)}>
          {sock(96, 84, -20, "#e7e2d8", "#7d8ca3", 0)}
          {sock(130, 80, 14, "#7d8ca3", "#e7e2d8", 1)}
          {sock(176, 82, -6, "#e7e2d8", "#7d8ca3", 2)}
          {sock(214, 86, 26, "#7d8ca3", "#e7e2d8", 3)}
        </g>
        <g className="part bob" style={d(0.3)}>
          {sock(268, 124, -30, "var(--ac)", "var(--bg-a1)", 4)}
          <text x="282" y="80" textAnchor="middle" className="hand acc">?</text>
        </g>
      </>
    );
  },

  /* Right There: a spinning wheel and a target mark */
  wheel: () => (
    <>
      <Bg floor={190} />
      <g className="part">
        <Shadow cx={160} cy={196} rx={60} ry={6} />
        <path className="g3" d="M150 176 h20 l8 18 h-36z" />
        <circle className="k" cx="160" cy="108" r="80" />
        <g className="spin">
          {Array.from({ length: 12 }, (_, i) => {
            const a1 = (i / 12) * Math.PI * 2, a2 = ((i + 1) / 12) * Math.PI * 2;
            return <path key={i} className={`n ${i === 0 ? "a" : i % 2 ? "g1" : "g3"}`} d={`M160 108 L${160 + Math.cos(a1) * 72} ${108 + Math.sin(a1) * 72} A72 72 0 0 1 ${160 + Math.cos(a2) * 72} ${108 + Math.sin(a2) * 72} Z`} />;
          })}
          {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return <circle key={i} className="n" cx={160 + Math.cos(a) * 76} cy={108 + Math.sin(a) * 76} r="2" style={F("#f5e6b8")} />; })}
        </g>
        <circle className="sph n" cx="160" cy="108" r="72" opacity="0.5" />
        <circle className="g2" cx="160" cy="108" r="12" />
        <circle className="hl" cx="157" cy="105" r="3" />
      </g>
      <g className="part" style={d(0.2)}>
        <path className="a" d="M148 12 h24 l-12 24 z" style={{ strokeWidth: 2 }} />
        <path className="la lw" d="M252 66 a96 96 0 0 1 4 60" />
        <path className="la lw" d="M68 150 a96 96 0 0 1 -4 -60" />
      </g>
    </>
  ),

  /* Moth: a lamp at night and a fluttering moth */
  moth: () => {
    const r = rng(11);
    return (
      <>
        <rect className="n" x="-40" y="-40" width="400" height="300" style={F("#151a2e")} />
        {Array.from({ length: 40 }, (_, i) => <circle key={i} className={`n ${i % 7 === 0 ? "blink" : ""}`} cx={r() * 320} cy={r() * 130} r={r() < 0.85 ? 0.7 : 1.3} style={F("#fff", { opacity: 0.3 + r() * 0.6, animationDelay: `${r() * 3}s` })} />)}
        <g className="part">
          {[90, 64, 42, 26].map((rr, i) => <circle key={i} className="n" cx="230" cy="70" r={rr} style={F("#ffe7a3", { opacity: 0.08 + i * 0.07 })} />)}
          <path className="n" d="M230 70 V214" style={{ stroke: "#2c3350", strokeWidth: 6 }} />
          <path className="n" d="M214 58 h32 l-6 -14 h-20z" style={F("#2c3350")} />
          <ellipse className="n" cx="230" cy="66" rx="12" ry="9" style={F("#fff3cc")} />
          <rect className="n" x="216" y="208" width="28" height="8" rx="2" style={F("#2c3350")} />
        </g>
        <g className="part" style={d(0.1)}>
          <path className="n" d="M40 180 C70 120 130 160 150 110 S190 80 196 84" style={{ fill: "none", stroke: "#9aa3c7", strokeWidth: 1.2, strokeDasharray: "2 5" }} />
        </g>
        <g className="part bob" style={d(0.2)}>
          <g transform="translate(120 120)">
            <path className="n" d="M0 0 C-30 -30 -46 -10 -40 6 C-34 18 -14 12 0 0 Z" style={F("#c9b89a")} />
            <path className="n" d="M0 0 C30 -30 46 -10 40 6 C34 18 14 12 0 0 Z" style={F("#c9b89a")} />
            <path className="n" d="M0 2 C-18 10 -26 28 -16 32 C-8 34 -2 18 0 2 Z" style={F("#b3a283")} />
            <path className="n" d="M0 2 C18 10 26 28 16 32 C8 34 2 18 0 2 Z" style={F("#b3a283")} />
            <circle className="a n" cx="-22" cy="-6" r="5" />
            <circle className="a n" cx="22" cy="-6" r="5" />
            <circle className="n" cx="-22" cy="-6" r="2" style={F("#151a2e")} />
            <circle className="n" cx="22" cy="-6" r="2" style={F("#151a2e")} />
            <ellipse className="n" cx="0" cy="6" rx="4" ry="16" style={F("#8a7a5e")} />
            <path className="n" d="M-2 -10 q-6 -10 -12 -12 M2 -10 q6 -10 12 -12" style={{ stroke: "#c9b89a", strokeWidth: 1.2, fill: "none" }} />
          </g>
        </g>
      </>
    );
  },
};

export default function Art({ name }: { name: string }) {
  const uid = useId().replace(/:/g, "");
  const scene = ART[name];
  return (
    <svg viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice" role="img" aria-hidden className="art">
      {scene ? scene((s) => `${uid}-${s}`) : <circle cx="160" cy="110" r="40" />}
    </svg>
  );
}
