"use client";

import { Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import ScrollRail from "@/components/common/ScrollRail";
import type { AutoScrollSpeed, StripGap } from "@/lib/preferences/rules";

import FileError from "../FileError";
import { comicErrorMessage, useComicPages } from "../hooks/useComicPages";
import { useScrollPages } from "../hooks/useScrollPages";
import { getComicPage } from "../readerUtils";
import type { ReaderEngineProps } from "../readerTypes";
import ReaderLoading from "../ReaderLoading";

/* Largura da tira com zoom 100% (webtoons são feitos para a tela do celular). */
const STRIP_WIDTH = 720;
/* Páginas depois da salva que carregam logo, para a volta ao ponto não pular. */
const EAGER_AFTER = 2;
/* Espaço entre as páginas (px). */
const GAPS: Record<StripGap, number> = { none: 0, small: 8, large: 24 };
/* Rolagem automática (px por segundo). */
const SPEEDS: Record<AutoScrollSpeed, number> = { slow: 40, medium: 80, fast: 160 };

/*
 * Leitor em rolagem do CBZ (webtoon, e quadrinhos com "Rolagem"): as
 * páginas uma embaixo da outra em rolagem vertical contínua (posição, volta
 * à página salva e controles em useScrollPages), na largura da tira ou da
 * tela, com o espaço escolhido entre elas. O botão de play desce a tira
 * sozinho na velocidade escolhida; rolar, tocar, usar o teclado ou chegar
 * ao fim pausa. O locator é o mesmo do ComicReader (`cbz-page:N`), então dá
 * para trocar o tipo do livro ou o modo de leitura sem perder o progresso.
 */
export default function WebtoonReader({
  bookId,
  bookUrl,
  locator,
  onReady,
  onPageChange,
  onProgressChange,
  zoom,
  strip,
}: ReaderEngineProps) {
  const { pages, status, errorKind, retry } = useComicPages(bookId, bookUrl);
  const totalPages = pages.length;

  const loadedRef = useRef(new Set<number>());
  const [loaded, setLoaded] = useState<Set<number>>(new Set());
  const [initialPage] = useState(() => getComicPage(locator));

  const callbacksRef = useRef({ onReady, onPageChange, onProgressChange });

  useEffect(() => {
    callbacksRef.current = { onReady, onPageChange, onProgressChange };
  });

  /* A altura da imagem só é a final depois que ela carrega. */
  const isSized = useCallback((index: number) => loadedRef.current.has(index), []);

  const { attachScroller, scroller, pageRefs, tryRestore } = useScrollPages({
    totalPages,
    initialPage,
    locatorPrefix: "cbz-page",
    parseLocator: getComicPage,
    isSized,
    callbacksRef,
  });

  const [playing, setPlaying] = useState(false);
  const speed = SPEEDS[strip.autoScrollSpeed];

  useEffect(() => {
    if (!playing || !scroller) return;

    let frame = 0;
    let last = performance.now();
    /* Posição com fração: o navegador arredonda o scrollTop. */
    let position = scroller.scrollTop;

    const tick = (now: number) => {
      position += (speed * (now - last)) / 1000;
      last = now;
      scroller.scrollTo({ top: position });

      if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1) {
        setPlaying(false);
        return;
      }

      frame = requestAnimationFrame(tick);
    };

    const pause = () => setPlaying(false);

    frame = requestAnimationFrame(tick);
    scroller.addEventListener("wheel", pause, { passive: true });
    window.addEventListener("keydown", pause);

    return () => {
      cancelAnimationFrame(frame);
      scroller.removeEventListener("wheel", pause);
      window.removeEventListener("keydown", pause);
    };
  }, [playing, scroller, speed]);

  function handleLoad(index: number) {
    loadedRef.current.add(index);
    setLoaded(new Set(loadedRef.current));
    tryRestore();
  }

  if (status === "error") {
    return (
      <FileError title="Não foi possível abrir o webtoon." message={comicErrorMessage(errorKind)} onRetry={retry} />
    );
  }

  if (status === "loading") {
    return <ReaderLoading>Abrindo webtoon...</ReaderLoading>;
  }

  const eagerUntil = initialPage + EAGER_AFTER;

  /* Tira: estreita (feita para celular) ou a largura da tela; o zoom multiplica. */
  const width = strip.stripWidth === "full" ? `${zoom * 100}%` : `min(100%, ${STRIP_WIDTH * zoom}px)`;

  return (
    <div
      className="group/overlay-scroll relative h-full w-full"
      /* Tocar ou arrastar (na tira ou na barra) pausa a rolagem automática. */
      onPointerDownCapture={(event) => {
        if (!(event.target as Element).closest("[data-auto-scroll]")) setPlaying(false);
      }}
    >
      <div ref={attachScroller} className="h-full w-full overflow-y-auto overflow-x-auto scrollbar-none">
        <div
          className="relative mx-auto flex flex-col"
          style={{ width, minWidth: strip.stripWidth === "full" ? "100%" : undefined, gap: GAPS[strip.stripGap] }}
        >
          {pages.map((url, index) => (
            // Blob URL local: next/image não otimiza esse tipo de origem.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={url}
              ref={(element) => {
                pageRefs.current[index] = element;
              }}
              src={url}
              alt={`Página ${index + 1} de ${totalPages}`}
              loading={index < eagerUntil ? "eager" : "lazy"}
              decoding="async"
              onLoad={() => handleLoad(index)}
              className={["block h-auto w-full", loaded.has(index) ? "" : "min-h-[60vh]"].join(" ")}
            />
          ))}
        </div>
      </div>

      {/* A barra do app, na borda direita. */}
      <ScrollRail target={scroller} axis="y" thickness={8} className="inset-y-1 right-1" />

      <button
        type="button"
        data-auto-scroll
        onClick={() => setPlaying((value) => !value)}
        aria-pressed={playing}
        aria-label={playing ? "Pausar rolagem automática" : "Rolagem automática"}
        title={playing ? "Pausar rolagem automática" : "Rolagem automática"}
        className={[
          "absolute bottom-4 right-5 z-20 flex size-11 cursor-pointer items-center justify-center border shadow-hard-sm backdrop-blur-sm transition-colors",
          playing
            ? "border-contrast bg-contrast text-primary"
            : "border-contrast/15 bg-darkest/70 text-contrast/80 hover:text-contrast",
        ].join(" ")}
      >
        {playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
      </button>
    </div>
  );
}
