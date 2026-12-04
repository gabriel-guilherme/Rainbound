export type StatTile = {
  label: string;
  value: string;
  /* Número em destaque (rosa), ex.: a nota média. */
  accent?: boolean;
};

/*
 * Quadros de números (perfil, páginas da obra e da série no Explorar):
 * número grande na fonte dos títulos e o rótulo embaixo, em minúsculas.
 */
export default function StatTiles({ tiles, size = "large" }: { tiles: StatTile[]; size?: "large" | "medium" }) {
  return (
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {tiles.map((tile) => (
        <div
          key={tile.label}
          className="flex flex-col-reverse gap-1 bg-primary px-4 py-4 shadow-[8px_8px_0_var(--color-shadow)] sm:px-5"
        >
          <dt className="text-sm text-contrast/75">{tile.label}</dt>
          <dd
            className={`title-shelf ${size === "large" ? "text-5xl" : "text-4xl sm:text-5xl"} ${
              tile.accent ? "text-danger" : "text-contrast"
            }`}
          >
            {tile.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
