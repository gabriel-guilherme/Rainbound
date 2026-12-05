import Link from "next/link";

import BookSpine from "@/components/books/BookSpine";
import { getSpineLook, getSpineLookForBook, toSpineBook, type SpineBook } from "@/lib/books/spine";
import { formatVolumeRanges, missingVolumes } from "@/lib/series/rules";
import { prisma } from "@/lib/services/prisma";

import CoverThumb from "./parts/CoverThumb";
import { VERTICAL_SCROLL } from "./parts/scrollClasses";
import WidgetCard from "./WidgetCard";
import type { WidgetProps } from "./types";

/* Posições mostradas por série na versão lombada (volumes e buracos). */
const SLOTS_PER_SERIES = 40;

type MissingItem = {
  id: number;
  name: string;
  missing: number[];
  /* Volumes na estante e buracos, em ordem (versão lombada). */
  slots: ({ kind: "book"; book: SpineBook } | { kind: "gap"; volume: number })[];
  coverUrl: string | null;
};

/*
 * "Volumes que faltam": as séries com buracos até o total (ou até o maior
 * volume que a pessoa tem), como uma lista de compras: "faltam 14–16, 22".
 * Clicar leva à página da série, onde os espaços vazios adicionam o
 * volume. Só para o dono (fora do catálogo do perfil). Duas versões
 * (`look`): capa e a lista, ou as lombadas com os buracos marcados.
 */
export default async function MissingVolumes({ variant, look, owner, isOwner }: WidgetProps) {
  if (!isOwner) return null;

  const rows = await prisma.series.findMany({
    where: { userId: owner.id },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      name: true,
      spineColor: true,
      totalVolumes: true,
      knownVolumes: true,
      books: { orderBy: [{ volumeNumber: "asc" }, { createdAt: "asc" }], include: { progress: true } },
    },
  });

  const series: MissingItem[] = rows
    .flatMap((row) => {
      const owned = row.books.flatMap((book) => (book.volumeNumber === null ? [] : [book.volumeNumber]));
      const missing = missingVolumes(owned, row.totalVolumes, row.knownVolumes);

      if (missing.length === 0) return [];

      const books = row.books
        .filter((book) => book.volumeNumber !== null)
        .map((book) => toSpineBook({ ...book, series: row }));
      const slots: MissingItem["slots"] = [
        ...books.map((book) => ({ kind: "book" as const, book })),
        ...missing.map((volume) => ({ kind: "gap" as const, volume })),
      ].sort((a, b) => slotNumber(a) - slotNumber(b));

      return [
        {
          id: row.id,
          name: row.name,
          missing,
          slots,
          coverUrl: row.books.find((book) => book.coverUrl)?.coverUrl ?? null,
        },
      ];
    })
    .slice(0, 24);

  return (
    <WidgetCard title="Volumes que faltam">
      {series.length === 0 ? (
        <p className="text-sm text-contrast/60">Nenhum volume faltando nas suas séries.</p>
      ) : (
        <ul
          className={`${VERTICAL_SCROLL} ${variant === "wide" && look === "cover" ? "grid gap-2 sm:grid-cols-2" : "flex flex-col gap-3"}`}
        >
          {series.map((item) => (
            <li key={item.id}>
              {look === "spine" ? <SpineRow item={item} /> : <CoverRow item={item} />}
            </li>
          ))}
        </ul>
      )}
    </WidgetCard>
  );
}

function slotNumber(slot: MissingItem["slots"][number]) {
  return slot.kind === "gap" ? slot.volume : (slot.book.volumeNumber ?? 0);
}

function missingLabel(item: MissingItem) {
  return `${item.missing.length === 1 ? "falta" : "faltam"} ${formatVolumeRanges(item.missing)}`;
}

function CoverRow({ item }: { item: MissingItem }) {
  return (
    <Link
      href={`/library/series/${item.id}`}
      className="group grid grid-cols-[36px_minmax(0,1fr)] items-center gap-3 bg-darkest/40 p-2 transition-colors hover:bg-secondary"
    >
      <CoverThumb coverUrl={item.coverUrl} width={36} />
      <span className="min-w-0">
        <span className="block truncate font-medium group-hover:text-danger">{item.name}</span>
        <span className="line-clamp-2 text-xs tabular-nums text-contrast/60">{missingLabel(item)}</span>
      </span>
    </Link>
  );
}

/* Lombadas em ordem com os buracos tracejados: dá para ver onde a coleção falha. */
function SpineRow({ item }: { item: MissingItem }) {
  const slots = item.slots.slice(0, SLOTS_PER_SERIES);
  const gapLook = getSpineLook(`series-${item.id}`, slots.find((slot) => slot.kind === "book")?.book.type ?? "BOOK", null);

  return (
    <div className="min-w-0">
      <ul aria-hidden="true" className="scrollbar-none flex items-end gap-[3px] overflow-x-auto card-plank pt-5 [zoom:0.5]">
        {slots.map((slot) =>
          slot.kind === "book" ? (
            <li key={`book-${slot.book.id}`} className="shrink-0">
              <BookSpine book={slot.book} look={getSpineLookForBook(slot.book)} />
            </li>
          ) : (
            <li
              key={`gap-${slot.volume}`}
              className="flex shrink-0 items-end justify-center border-2 border-dashed border-contrast/30 pb-2 text-[22px] tabular-nums text-contrast/50"
              style={{ width: gapLook.width, height: gapLook.height }}
            >
              {slot.volume}
            </li>
          ),
        )}
      </ul>

      <Link href={`/library/series/${item.id}`} className="mt-2 block min-w-0 hover:text-danger">
        <span className="block truncate text-sm font-medium">{item.name}</span>
        <span className="block truncate text-xs tabular-nums text-contrast/55">{missingLabel(item)}</span>
      </Link>
    </div>
  );
}
