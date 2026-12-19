import Image from "next/image";
import { Check } from "lucide-react";

import { fieldClass } from "@/components/common/fieldStyles";
import { DEFAULT_COVER } from "@rainbound/core/books/labels";
import { formatVolumeNumber } from "@rainbound/core/series/rules";
import type { SeriesCandidate } from "@rainbound/core/series/server/series";
import { formatCreators } from "@rainbound/core/books/creators";

type ShelfCandidateRowProps = {
  book: SeriesCandidate;
  /* Número digitado; undefined = não escolhido. */
  volume: string | undefined;
  /* Escolha de um livro só para um espaço: bolinha e sem campo de número. */
  single: boolean;
  problem: string | null;
  onToggle: () => void;
  onVolumeChange: (volume: string) => void;
};

/* Um livro da estante na janela "Adicionar volumes" da série. */
export default function ShelfCandidateRow({
  book,
  volume,
  single,
  problem,
  onToggle,
  onVolumeChange,
}: ShelfCandidateRowProps) {
  const isChosen = volume !== undefined;

  return (
    <li className={`flex items-center gap-3 px-2 py-2 ${isChosen ? "bg-secondary/60" : ""}`}>
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={isChosen}
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
      >
        <span
          aria-hidden="true"
          className={`flex size-5 shrink-0 items-center justify-center ring-2 ring-inset ${isChosen ? "bg-contrast text-primary ring-contrast" : "ring-contrast/40"} ${single ? "rounded-full" : ""}`}
        >
          {isChosen && <Check size={14} strokeWidth={3} />}
        </span>
        <span className="relative block h-12 w-[2.1rem] shrink-0 bg-darkest">
          <Image src={book.coverUrl ?? DEFAULT_COVER} alt="" fill sizes="34px" className="object-cover" />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-sm text-contrast">{book.title}</span>
          <span className="truncate text-xs text-contrast/60">
            {formatCreators(book.creator) || "Sem autor"}
            {book.guess !== null && !single && ` · parece o vol. ${formatVolumeNumber(book.guess)}`}
          </span>
        </span>
      </button>

      {isChosen && !single && (
        <label className="flex shrink-0 items-center gap-1.5 text-xs text-contrast/70">
          vol.
          <input
            inputMode="decimal"
            value={volume}
            onChange={(event) => onVolumeChange(event.target.value)}
            aria-label={`Volume de ${book.title}`}
            aria-invalid={Boolean(problem)}
            title={problem ?? undefined}
            className={`${fieldClass.replace("w-full ", "")} h-9 w-16 px-1 text-center aria-invalid:border-danger`}
          />
        </label>
      )}
    </li>
  );
}
