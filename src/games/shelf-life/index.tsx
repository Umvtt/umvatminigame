import { useEffect, useMemo, useRef, useState } from "react";
import Result from "../../components/Result";
import { nudge, sparkle } from "../../lib/celebrate";
import { formatSeconds } from "../../lib/format";
import { tx } from "../../lib/i18n";
import { play } from "../../lib/sound";
import { useOnStart, useRun } from "../_kit";

export const BEST_KEY = "shelf-life:best";
const SIZES: [number, number][] = [[5, 2], [6, 3], [7, 3], [8, 4]];
const COLORS = ["#e85d4a", "#f2c230", "#3a86d6", "#2a9d8f", "#9b85f0", "#d39a52", "#e88aa0", "#7fb2ee", "#9fd8b8", "#c8443b", "#8d949e", "#b07a45"];

type Cell = [number, number];
type Piece = { id: number; cells: Cell[]; color: string };

const norm = (cs: Cell[]): Cell[] => { const mx = Math.min(...cs.map((c) => c[0])), my = Math.min(...cs.map((c) => c[1])); return cs.map(([x, y]) => [x - mx, y - my] as Cell).sort((a, b) => a[1] - b[1] || a[0] - b[0]); };
const rotate = (cs: Cell[]) => norm(cs.map(([x, y]) => [-y, x] as Cell));

/** Cut the shelf into random pieces of 2–4 boxes, so a perfect fit always exists. */
function cut(w: number, h: number): Piece[] {
  const owner = Array.from({ length: h }, () => Array(w).fill(-1));
  const pieces: Piece[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (owner[y][x] >= 0) continue;
    const id = pieces.length, cells: Cell[] = [[x, y]];
    owner[y][x] = id;
    const want = 2 + Math.floor(Math.random() * 3);
    while (cells.length < want) {
      const opts: Cell[] = [];
      for (const [cx, cy] of cells) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy; if (nx >= 0 && ny >= 0 && nx < w && ny < h && owner[ny][nx] < 0) opts.push([nx, ny]); }
      if (!opts.length) break;
      const [nx, ny] = opts[Math.floor(Math.random() * opts.length)];
      owner[ny][nx] = id; cells.push([nx, ny]);
    }
    pieces.push({ id, cells, color: COLORS[id % COLORS.length] });
  }
  // shuffle and spin them, so you have to work it out
  return pieces.map((p) => { let c = norm(p.cells); for (let k = Math.floor(Math.random() * 4); k > 0; k--) c = rotate(c); return { ...p, cells: c }; }).sort(() => Math.random() - 0.5);
}

function Shelf({ level, onDone }: { level: number; onDone: () => void }) {
  const [w, h] = SIZES[level];
  const start = useMemo(() => cut(w, h), [w, h]);
  const [tray, setTray] = useState<Piece[]>(start);
  const [placed, setPlaced] = useState<{ p: Piece; x: number; y: number }[]>([]);
  const [sel, setSel] = useState<number | null>(start[0]?.id ?? null);
  const [hover, setHover] = useState<Cell | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const grid = useMemo(() => {
    const g: (string | null)[][] = Array.from({ length: h }, () => Array(w).fill(null));
    for (const q of placed) for (const [cx, cy] of q.p.cells) g[q.y + cy][q.x + cx] = q.p.color;
    return g;
  }, [placed, w, h]);
  const piece = tray.find((p) => p.id === sel) ?? null;
  const fits = (p: Piece, x: number, y: number) => p.cells.every(([cx, cy]) => x + cx < w && y + cy < h && !grid[y + cy][x + cx]);

  const spin = () => { if (!piece) return; setTray(tray.map((p) => (p.id === piece.id ? { ...p, cells: rotate(p.cells) } : p))); play("tick"); };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "r" || e.key === "R") { e.preventDefault(); spin(); } };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  });
  const clickCell = (x: number, y: number) => {
    const at = placed.find((q) => q.p.cells.some(([cx, cy]) => q.x + cx === x && q.y + cy === y));
    if (at) { setPlaced(placed.filter((q) => q !== at)); setTray([...tray, at.p]); setSel(at.p.id); play("tick"); return; }
    if (!piece) return;
    if (!fits(piece, x, y)) { play("thud"); nudge(box.current); return; }
    const next = [...placed, { p: piece, x, y }];
    setPlaced(next);
    const rest = tray.filter((p) => p.id !== piece.id);
    setTray(rest); setSel(rest[0]?.id ?? null); play("tap");
    if (!rest.length) { play("success"); sparkle(box.current); window.setTimeout(onDone, 900); }
  };
  const preview = piece && hover && fits(piece, hover[0], hover[1]) ? piece.cells.map(([cx, cy]) => `${hover[0] + cx},${hover[1] + cy}`) : [];

  return (
    <div className="kit">
      <div className="kit-hud mono"><span>{tx("Shelf", "Raf")} <b>{level + 1}</b> / {SIZES.length}</span><span>{tx(`${tray.length} items left`, `${tray.length} parça kaldı`)}</span></div>
      <div className="sl-shelf" ref={box} style={{ gridTemplateColumns: `repeat(${w}, 1fr)` }} onPointerLeave={() => setHover(null)}>
        {grid.flatMap((row, y) => row.map((c, x) => (
          <button key={`${x},${y}`} type="button" className={`sl-cell ${c ? "is-full" : ""} ${preview.includes(`${x},${y}`) ? "is-preview" : ""}`} style={c ? { background: c } : undefined} onPointerEnter={() => setHover([x, y])} onClick={() => clickCell(x, y)} aria-label={tx(`Shelf space ${x + 1}, ${y + 1}`, `Raf yeri ${x + 1}, ${y + 1}`)} />
        )))}
      </div>
      <div className="sl-tray" role="group" aria-label={tx("Items to place", "Yerleştirilecek parçalar")}>
        {tray.map((p) => {
          const pw = Math.max(...p.cells.map((c) => c[0])) + 1, ph = Math.max(...p.cells.map((c) => c[1])) + 1;
          return (
            <button key={p.id} type="button" className={`sl-piece ${sel === p.id ? "is-sel" : ""}`} onClick={() => { if (sel === p.id) spin(); else { setSel(p.id); play("tick"); } }} style={{ gridTemplateColumns: `repeat(${pw}, 18px)`, gridTemplateRows: `repeat(${ph}, 18px)` }}>
              {p.cells.map(([cx, cy], i) => <i key={i} style={{ gridColumn: cx + 1, gridRow: cy + 1, background: p.color }} />)}
            </button>
          );
        })}
      </div>
      <div className="kit-row"><button type="button" className="button button-ghost" onClick={spin} disabled={!piece}>⟳ {tx("Rotate (R)", "Döndür (R)")}</button></div>
      <p className="kit-note game-note mono">{tx("Pick an item from the tray (click it again, or R, to rotate), then click where its top-left box should go. Click a placed item to take it back. Fill the shelf with no gaps.", "Tepsiden bir parça seç (döndürmek için tekrar tıkla ya da R), sonra sol üst kutusunun gideceği yere tıkla. Yerleşmiş parçayı geri almak için ona tıkla. Rafı boşluk bırakmadan doldur.")}</p>
    </div>
  );
}

export default function ShelfLife() {
  const run = useRun("shelf-life", BEST_KEY, false);
  const [level, setLevel] = useState(0);
  const [start, setStart] = useState(() => performance.now());
  useOnStart(() => setStart(performance.now()));
  if (run.end) {
    return (
      <Result
        slug="shelf-life"
        eyebrow={run.end.newBest ? tx("Four shelves · new best", "Dört raf · yeni rekor") : tx("Four shelves", "Dört raf")}
        title={run.end.score < 90 ? tx("Not a gap in sight.", "Hiç boşluk yok.") : tx("Neatly stocked.", "Düzgünce dizildi.")}
        stat={{ value: formatSeconds(run.end.score), label: tx("total time", "toplam süre") }}
        onReplay={() => { setLevel(0); setStart(performance.now()); run.replay(); }}
        share={tx(`Doodad · Shelf Life: four shelves in ${formatSeconds(run.end.score)}.`, `Doodad · Raf: dört raf ${formatSeconds(run.end.score)} içinde.`)}
      >
        <p className="lede">{tx(`Your best is ${formatSeconds(run.end.best)}. Every shelf is cut from a perfect fit, so there's always a way.`, `Rekorun ${formatSeconds(run.end.best)}. Her raf kusursuz bir yerleşimden kesilir, yani her zaman bir yolu vardır.`)}</p>
      </Result>
    );
  }
  return <Shelf key={`${run.key}-${level}`} level={level} onDone={() => { if (level + 1 < SIZES.length) setLevel(level + 1); else run.finish(+((performance.now() - start) / 1000).toFixed(1)); }} />;
}
