import Image from "next/image";

import { DEFAULT_COVER } from "@rainbound/core/books/labels";

/* Capa pequena dos widgets (listas, grupos de séries e prateleiras). */
export default function CoverThumb({
  coverUrl,
  width,
  className = "",
}: {
  coverUrl: string | null;
  /* Largura em px (a altura segue a proporção de capa, 7:10); sem ela, a da coluna. */
  width?: number;
  className?: string;
}) {
  return (
    <span
      className={`relative block aspect-[7/10] shrink-0 ${width ? "" : "w-full"} ${className}`}
      style={width ? { width } : undefined}
    >
      <Image src={coverUrl ?? DEFAULT_COVER} alt="" fill sizes={`${width ?? 64}px`} className="object-cover" />
    </span>
  );
}
