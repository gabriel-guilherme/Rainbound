"use client";

import { useEffect, useRef, useState } from "react";

import FileError from "../FileError";
import { comicErrorMessage, useComicPages } from "../hooks/useComicPages";
import { calculateProgress, getComicPage } from "../readerUtils";
import type { ReaderEngineProps } from "../readerTypes";
import ReaderLoading from "../ReaderLoading";

const SPREAD_MIN_WIDTH = 800;

/*
 * Primeira página da dupla que contém `page`. Com duas páginas, a capa
 * fica sozinha e depois vêm os pares (2-3, 4-5...), como no livro aberto.
 */
function spreadStart(page: number, twoPages: boolean) {
  if (!twoPages || page <= 1) return page;

  return page % 2 === 0 ? page : page - 1;
}

function spreadEnd(start: number, twoPages: boolean, totalPages: number) {
  return twoPages && start > 1 ? Math.min(start + 1, totalPages) : start;
}

/*
 * Leitor de CBZ: o arquivo é um ZIP de imagens (aberto por useComicPages).
 * Mostra uma página ou duas lado a lado ("Duas se couber", em telas
 * largas), na ordem do sentido de leitura, com o ajuste escolhido
 * (página inteira, largura ou altura) e o zoom por cima. Na Rolagem e no
 * webtoon, o Reader usa o WebtoonReader.
 */
export default function ComicReader({
  bookId,
  bookUrl,
  locator,
  onReady,
  onPageChange,
  onProgressChange,
  zoom,
  comic,
  direction,
}: ReaderEngineProps) {
  const { pages, status, errorKind, retry } = useComicPages(bookId, bookUrl);
  const [pageNumber, setPageNumber] = useState(() => getComicPage(locator));

  /* A área, em estado: mede se cabem duas páginas. */
  const [viewer, setViewer] = useState<HTMLDivElement | null>(null);
  const [isWide, setIsWide] = useState(false);

  const totalPages = pages.length;
  const twoPages = comic.comicSpread === "auto" && isWide && totalPages > 1;
  const start = spreadStart(Math.min(pageNumber, Math.max(totalPages, 1)), twoPages);
  const end = spreadEnd(start, twoPages, totalPages);

  const callbacksRef = useRef({ onReady, onPageChange, onProgressChange });
  /* Lido pelos controles (criados uma vez), que precisam saber da dupla. */
  const twoPagesRef = useRef(twoPages);

  useEffect(() => {
    callbacksRef.current = { onReady, onPageChange, onProgressChange };
    twoPagesRef.current = twoPages;
  });

  /* Cabem duas páginas: área larga e deitada. */
  useEffect(() => {
    if (!viewer) return;

    const measure = () => {
      setIsWide(viewer.clientWidth >= SPREAD_MIN_WIDTH && viewer.clientWidth > viewer.clientHeight);
    };

    measure();

    const observer = new ResizeObserver(measure);

    observer.observe(viewer);

    return () => observer.disconnect();
  }, [viewer]);

  /*
   * Entrega o controle ao Reader quando as páginas estão prontas. Avançar
   * e voltar andam uma dupla inteira quando há duas páginas.
   */
  useEffect(() => {
    if (!totalPages) return;

    const clamp = (page: number) => Math.min(Math.max(page, 1), totalPages);

    callbacksRef.current.onReady({
      previous: () =>
        setPageNumber((page) => {
          const two = twoPagesRef.current;

          return clamp(spreadStart(spreadStart(page, two) - 1, two));
        }),
      next: () =>
        setPageNumber((page) => {
          const two = twoPagesRef.current;

          return clamp(spreadEnd(spreadStart(page, two), two, totalPages) + 1);
        }),
      goToPage: (page) => setPageNumber(clamp(page)),
      goToLocator: (locator) => setPageNumber(clamp(getComicPage(locator))),
    });

    setPageNumber((page) => clamp(page));
  }, [totalPages]);

  /* Posição: a primeira página da dupla; o progresso conta até a última. */
  useEffect(() => {
    if (!totalPages || start > totalPages) return;

    const percentage = calculateProgress(end, totalPages);

    callbacksRef.current.onPageChange({
      currentPage: start,
      totalPages,
      progress: percentage,
      atStart: start <= 1,
      atEnd: end >= totalPages,
      chapterTitle: "",
    });

    callbacksRef.current.onProgressChange({
      currentPosition: start - 1,
      totalPositions: totalPages,
      percentage,
      locator: `cbz-page:${start}`,
    });
  }, [start, end, totalPages]);

  /* Com zoom ou ajuste que rola, cada página nova começa do começo. */
  useEffect(() => {
    viewer?.scrollTo({ top: 0, left: 0 });
  }, [viewer, start]);

  if (status === "error") {
    return (
      <FileError
        title="Não foi possível abrir o CBZ."
        message={comicErrorMessage(errorKind)}
        onRetry={retry}
      />
    );
  }

  if (status === "loading") {
    return <ReaderLoading>Abrindo quadrinho...</ReaderLoading>;
  }

  const shown = end > start ? [start, end] : [start];
  /* Direita para a esquerda: a primeira página da dupla fica à direita. */
  const ordered = direction === "rtl" ? [...shown].reverse() : shown;
  const isPair = ordered.length === 2;
  const fit = comic.comicFit;
  const next = pages[end];

  /*
   * 100% = o ajuste escolhido. Acima disso a área cresce e o contêiner
   * rola (centralizar com flex cortaria a borda esquerda).
   */
  const frameStyle =
    fit === "page"
      ? { width: `${zoom * 100}%`, height: `${zoom * 100}%` }
      : fit === "width"
        ? { width: `${zoom * 100}%` }
        : { height: `${zoom * 100}%` };

  const frameClass = [
    "flex justify-center p-2 sm:p-4",
    fit === "page" ? "min-h-full min-w-full" : "",
    fit === "width" ? "min-w-full items-start" : "",
    fit === "height" ? "w-max min-w-full items-stretch" : "",
  ].join(" ");

  /* Na dupla, as páginas se encostam no meio, como o livro aberto. */
  function imageClass(index: number) {
    if (fit === "width") return isPair ? "h-fit w-1/2" : "h-fit w-full";
    if (fit === "height") return "h-full w-auto max-w-none";

    const side = !isPair ? "" : index === 0 ? "object-right" : "object-left";

    return `h-full min-w-0 object-contain ${isPair ? "w-1/2" : "w-full"} ${side}`;
  }

  return (
    <div ref={setViewer} className="h-full w-full overflow-auto scrollbar-thin">
      <div className={frameClass} style={frameStyle}>
        {ordered.map((page, index) => (
          // Blob URL local: next/image não otimiza esse tipo de origem.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={pages[page - 1]}
            src={pages[page - 1]}
            alt={`Página ${page} de ${totalPages}`}
            className={`drop-shadow-2xl ${imageClass(index)}`}
          />
        ))}
      </div>

      {/* Pré-carrega a próxima página. */}
      {next && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={next} alt="" aria-hidden="true" className="hidden" />
      )}
    </div>
  );
}
