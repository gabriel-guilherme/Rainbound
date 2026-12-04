"use client";

import Link from "next/link";
import { Layers, X } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";

import { listMySeriesSlots, setBookSeries } from "@/app/(main)/library/series/actions";
import { formatVolumeNumber, suggestSeriesSlot } from "@/lib/series/rules";
import type { SeriesSlots } from "@/lib/series/server";

import SeriesSlotPicker from "./SeriesSlotPicker";

type Current = { id: number; name: string; volumeNumber: number | null } | null;

type BookSeriesFieldProps = {
  bookId: number;
  current: Current;
  /* Para sugerir a série e o volume quando o livro está fora de série. */
  title: string;
  creator: string | null;
  /* Abre a janela ao chegar (`?serie=abrir`, do menu do livro na estante). */
  initialOpen?: boolean;
};

/*
 * Série do livro na página dele: uma linha com a série e o volume (link
 * para a série). Pôr, trocar de espaço ou tirar abre uma janela por cima,
 * para a página não mudar de tamanho com a grade de volumes.
 */
export default function BookSeriesField({ initialOpen = false, ...props }: BookSeriesFieldProps) {
  const { current } = props;
  const [isOpen, setIsOpen] = useState(initialOpen);

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <Layers size={16} aria-hidden="true" className="text-contrast/60" />
        {current ? (
          <Link
            href={`/library/series/${current.id}`}
            className="text-contrast/85 underline-offset-4 transition-colors hover:text-contrast hover:underline"
          >
            Série {current.name}
            {current.volumeNumber != null && ` · volume ${formatVolumeNumber(current.volumeNumber)}`}
          </Link>
        ) : (
          <span className="text-contrast/60">Fora de série</span>
        )}
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="cursor-pointer text-contrast/60 underline underline-offset-4 transition-colors hover:text-contrast"
        >
          {current ? "Trocar" : "Pôr numa série"}
        </button>
      </div>

      {isOpen && <SeriesDialog {...props} onClose={() => setIsOpen(false)} />}
    </>
  );
}

function SeriesDialog({
  bookId,
  current,
  title,
  creator,
  onClose,
}: Omit<BookSeriesFieldProps, "initialOpen"> & { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [series, setSeries] = useState<SeriesSlots[] | null>(null);
  const [value, setValue] = useState({
    seriesId: current?.id ?? null,
    volume: current?.volumeNumber != null ? String(current.volumeNumber) : "",
  });
  const [error, setError] = useState("");
  const [suggested, setSuggested] = useState(false);
  const [isPending, startTransition] = useTransition();

  const hasSeries = current !== null;

  useEffect(() => {
    dialogRef.current?.showModal();
    listMySeriesSlots()
      .then((list) => {
        setSeries(list);

        const suggestion = hasSeries ? null : suggestSeriesSlot(list, title, creator, bookId);

        if (suggestion) {
          setValue(suggestion);
          setSuggested(true);
        }
      })
      .catch(() => setSeries([]));
  }, [bookId, creator, hasSeries, title]);

  function save(seriesId: number | null) {
    setError("");

    startTransition(async () => {
      const result = await setBookSeries(bookId, seriesId, value.volume);

      if (result.error) {
        setError(result.error);
        return;
      }

      dialogRef.current?.close();
    });
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="book-series-title"
      onClose={onClose}
      className="m-auto w-[min(34rem,calc(100vw-2rem))] bg-primary p-0 text-contrast shadow-[8px_8px_0_var(--color-shadow)] backdrop:bg-scrim"
    >
      <div className="flex items-center justify-between gap-3 border-b border-contrast/10 px-5 py-3.5">
        <h2 id="book-series-title" className="title-shelf text-3xl">
          Série e volume
        </h2>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Fechar"
          className="flex size-10 cursor-pointer items-center justify-center text-contrast/70 transition-colors hover:bg-contrast/10 hover:text-contrast"
        >
          <X size={18} />
        </button>
      </div>

      <div className="p-5 text-sm font-medium">
        {series === null ? (
          <p className="text-contrast/60">Carregando séries…</p>
        ) : series.length === 0 ? (
          <p className="font-normal text-contrast/70">
            Você ainda não tem séries.{" "}
            <Link href="/library/new?modo=serie" className="underline underline-offset-4 hover:text-contrast">
              Criar uma série
            </Link>
          </p>
        ) : (
          <>
            {suggested && (
              <p className="mb-4 bg-darkest/50 px-3 py-2 text-xs font-normal text-contrast/75">
                Sugestão pelo título e autor do livro: confira a série e o volume antes de salvar.
              </p>
            )}
            <SeriesSlotPicker
              series={series}
              seriesId={value.seriesId}
              volume={value.volume}
              onChange={setValue}
              bookId={bookId}
            />
          </>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-contrast/10 px-5 py-3.5">
        {error && (
          <p role="alert" className="w-full text-sm text-danger">
            {error}
          </p>
        )}
        {current && (
          <button
            type="button"
            onClick={() => save(null)}
            disabled={isPending}
            className="btn-shelf mr-auto text-danger ring-1 ring-inset ring-danger/45 hover:bg-danger/10"
          >
            Tirar da série
          </button>
        )}
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className="btn-shelf ml-auto text-contrast ring-2 ring-inset ring-secondary hover:bg-secondary"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={() => save(value.seriesId)}
          disabled={isPending || !value.seriesId}
          className="btn-shelf bg-danger text-primary hover:bg-contrast disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isPending ? "Salvando..." : "Salvar"}
        </button>
      </div>
    </dialog>
  );
}
