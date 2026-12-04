import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";

import { skipBatchVolume } from "@/app/(main)/library/series/batchActions";
import BatchPullButton from "@/components/books/BatchPullButton";
import SkipVolumeButton from "@/components/books/SkipVolumeButton";
import { formatVolumeNumber } from "@/lib/series/rules";
import type { BatchNavigation } from "@/lib/series/server";

/*
 * Barra da edição em sequência depois do cadastro em lote: passa pelos
 * volumes novos um por um, na página de cada livro. O livro já se salva
 * sozinho; "Da estante" usa no lugar dele um livro que a pessoa já tem,
 * "Pular" tira este volume (o espaço fica vazio na série), e "Terminar"
 * sai para a página da série.
 */
export default function SeriesBatchBar({ nav }: { nav: BatchNavigation }) {
  const seriesHref = `/library/series/${nav.seriesId}`;
  const nextLabel =
    nav.next?.volumeNumber != null ? `Próximo: vol. ${formatVolumeNumber(nav.next.volumeNumber)}` : "Próximo";

  return (
    <nav
      aria-label="Completar os volumes da série"
      className="sticky top-20 z-40 -mx-4 mb-4 flex flex-wrap items-center gap-x-6 gap-y-3 bg-primary px-4 py-3 shadow-[0_6px_0_rgb(0_0_0/0.25)] sm:top-24 sm:mx-0"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p className="truncate text-sm text-contrast">
          Completando <strong className="font-semibold">{nav.seriesName}</strong>
          <span className="text-contrast/70">
            {" "}
            · {nav.position} de {nav.total}
          </span>
        </p>
        <div aria-hidden="true" className="h-1 max-w-80 bg-darkest">
          <span className="block h-1 bg-interaction" style={{ width: `${(nav.position / nav.total) * 100}%` }} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {nav.previous && (
          <Link
            href={nav.previous.href}
            aria-label="Volume anterior"
            className="flex size-10 items-center justify-center text-contrast/75 ring-2 ring-inset ring-secondary transition-colors hover:bg-secondary hover:text-contrast"
          >
            <ArrowLeft size={18} />
          </Link>
        )}

        {nav.volumeNumber !== null && (
          <BatchPullButton
            bookId={nav.bookId}
            seriesId={nav.seriesId}
            seriesName={nav.seriesName}
            volume={nav.volumeNumber}
            from={nav.from}
            to={nav.to}
          />
        )}

        <form action={skipBatchVolume}>
          <input type="hidden" name="bookId" value={nav.bookId} />
          <input type="hidden" name="seriesId" value={nav.seriesId} />
          <input type="hidden" name="from" value={nav.from} />
          <input type="hidden" name="to" value={nav.to} />
          <SkipVolumeButton />
        </form>

        <Link
          href={nav.next?.href ?? seriesHref}
          className="btn-shelf bg-danger text-primary hover:bg-contrast"
        >
          {nav.next ? nextLabel : "Concluir"}
          {nav.next && <ArrowRight size={18} aria-hidden="true" />}
        </Link>

        {nav.next && (
          <Link href={seriesHref} className="px-2 text-sm text-contrast/70 transition-colors hover:text-contrast">
            Terminar
          </Link>
        )}
      </div>
    </nav>
  );
}
