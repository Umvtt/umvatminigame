/**
 * Each game's picture: a lit, textured icon (public/art/<name>.webp) on a plate tinted
 * with the game's colour. `eager` loads it straight away (for pictures visible on arrival).
 */
export default function Art({ name, eager = false }: { name: string; eager?: boolean }) {
  return (
    <span className="art" aria-hidden>
      <img
        src={`${import.meta.env.BASE_URL}art/${name}.webp`}
        alt=""
        width={512}
        height={512}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        draggable={false}
      />
    </span>
  );
}
