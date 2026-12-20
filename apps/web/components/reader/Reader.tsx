"use client";

import BookmarksPanel from "@/components/reader/panels/BookmarksPanel";
import FullscreenButton from "@/components/reader/FullScreenButton";
import HeaderActionWindow from "@/components/reader/panels/HeaderActionWindow";
import NavigatorPanel from "@/components/reader/panels/NavigatorPanel";
import ReaderFooter from "@/components/reader/ReaderFooter";
import ReaderNavigation from "@/components/reader/ReaderNavigation";
import ReaderBackLinks from "@/components/reader/ReaderBackLinks";
import ReaderSettingsWindow from "@/components/reader/panels/ReaderSettingsWindow";
import UnsupportedFormat from "@/components/reader/UnsupportedFormat";
import NextVolumePrompt from "@/components/reader/NextVolumePrompt";
import { useBookmarks } from "@/components/reader/hooks/useBookmarks";
import { isPageTap, useImmersiveControls } from "@/components/reader/hooks/useImmersiveControls";
import { usePageTurn } from "@/components/reader/hooks/usePageTurn";
import { useReaderKeyboard } from "@/components/reader/hooks/useReaderKeyboard";
import { useReaderProgress } from "@/components/reader/hooks/useReaderProgress";
import type { ReaderPreferences } from "@rainbound/core/preferences/rules";
import { useReaderSettings } from "@/components/reader/hooks/useReaderSettings";
import SessionFinishedNotice from "@/components/reading-session/SessionFinishedNotice";
import ReadingTracker from "@/components/reading-streak/ReadingTracker";
import StreakNotice from "@/components/reading-streak/StreakNotice";
import type { StreakSummary } from "@rainbound/core/streak/rules";
import type { NextVolume } from "@rainbound/core/series/server/series";

import { Bookmark as BookmarkIcon, Expand, Info, ListOrdered, Minimize } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useRef, useState, type ComponentType } from "react";
import type {
  Bookmark,
  Chapter,
  PageInfo,
  ReaderController,
  ReaderEngineProps,
  ReaderProgress,
} from "./readerTypes";
import type { ContentType, FileFormat } from "@rainbound/db/enums";
import { getReadingDirection } from "./readerUtils";

/*
 * Motores de leitura (decisão registrada no CLAUDE.md):
 * - PDF: react-pdf
 * - EPUB: @likecoin/epub-ts
 * - CBZ: leitor próprio de imagens (fflate); webtoon, em rolagem vertical
 * - CBR: não suportado (converter para CBZ)
 */
const engines: Partial<Record<FileFormat, ComponentType<ReaderEngineProps>>> = {
  PDF: dynamic(() => import("@/components/reader/engines/PdfReader"), { ssr: false }),
  EPUB: dynamic(() => import("@/components/reader/engines/epub/EpubReader"), { ssr: false }),
  CBZ: dynamic(() => import("@/components/reader/engines/ComicReader"), { ssr: false }),
};

const WebtoonEngine = dynamic(() => import("@/components/reader/engines/WebtoonReader"), { ssr: false });
const PdfScrollEngine = dynamic(() => import("@/components/reader/engines/PdfScrollReader"), { ssr: false });

/* Opções das rolagens: as de imagens têm todas; o EPUB, só a rolagem automática. */
const IMAGE_STRIP_PARTS = ["stripWidth", "stripGap", "autoScrollSpeed"] as const;
const EPUB_STRIP_PARTS = ["autoScrollSpeed"] as const;

/* Formatos navegados por página (com seletor de página). */
const PAGED_FORMATS: FileFormat[] = ["PDF", "CBZ"];

const initialPageInfo: PageInfo = {
  currentPage: 1,
  totalPages: 0,
  progress: 0,
  atStart: true,
  atEnd: false,
  chapterTitle: "",
};

/*
 * Leitor em tela cheia: junta o motor do formato, o cabeçalho (navegação,
 * marcadores, configurações, tela cheia), as setas, o teclado e o rodapé.
 * Tudo o que vai para o motor (`handleReady`, `turnPage` e os setters)
 * não muda entre renderizações: o motor recarregaria o livro.
 */
export default function Reader({
  bookId,
  bookUrl,
  title,
  coverUrl = null,
  format,
  type,
  locator,
  savedProgress,
  bookmarks: initialBookmarks,
  streak,
  preferences,
  nextVolume,
  offline = false,
}: {
  bookId: number;
  bookUrl: string;
  title: string;
  /* Para a lista do que espera a internet (livro baixado já guarda a dele). */
  coverUrl?: string | null;
  format: FileFormat;
  type: ContentType;
  locator?: string | null;
  /* Marcador padrão: progresso salvo no banco. */
  savedProgress: ReaderProgress | null;
  bookmarks: Bookmark[];
  /* Sequência de leitura quando a página abriu. */
  streak: StreakSummary;
  /* Configurações do leitor salvas na conta (null: nunca salvou). */
  preferences: ReaderPreferences | null;
  nextVolume: NextVolume | null;
  offline?: boolean;
}) {
  const isWebtoon = format === "CBZ" && type === "WEBTOON";
  const settings = useReaderSettings(format, preferences, offline, isWebtoon);
  const { theme, zoom, limits } = settings;
  const hasPageLayout = format === "PDF" || format === "CBZ";
  const isVertical = hasPageLayout && settings.pages.flow === "scrolled";
  const Engine = isVertical ? (format === "PDF" ? PdfScrollEngine : WebtoonEngine) : engines[format];
  const isPaged = PAGED_FORMATS.includes(format);
  const direction = getReadingDirection(type, format, hasPageLayout ? settings.pages.direction : "auto");

  const controllerRef = useRef<ReaderController | null>(null);

  const [initialBookUrl] = useState(bookUrl);

  const [pageInfo, setPageInfo] = useState<PageInfo>(initialPageInfo);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [readerProgress, setReaderProgress] = useState<ReaderProgress | null>(
    null,
  );
  const [isReady, setIsReady] = useState(false);
  const [isNavigatorOpen, setIsNavigatorOpen] = useState(false);
  const [isBookmarksOpen, setIsBookmarksOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  /*
   * Celular: esconde cabeçalho, rodapé e setas para o conteúdo ocupar
   * a tela toda (no lugar da tela cheia do navegador, que o Safari do
   * iPhone não oferece). As páginas viram arrastando para o lado; os
   * botões por cima da leitura aparecem com um toque.
   */
  const { isImmersive, chromeClassName, enterImmersive, exitImmersive, handleTap, controlsHidden } =
    useImmersiveControls();

  const canZoom = Boolean(Engine) && limits.max > limits.min;

  const { saved, forceSave } = useReaderProgress({
    bookId,
    title,
    coverUrl,
    progress: readerProgress,
    initialSaved: savedProgress,
    delay: 800,
    offline,
  });

  const { bookmarks, addBookmark, renameBookmark, removeBookmark } =
    useBookmarks(bookId, initialBookmarks, readerProgress, offline);

  const handleReady = useCallback((controller: ReaderController) => {
    controllerRef.current = controller;
    setIsReady(true);
  }, []);

  const { currentPage, totalPages } = pageInfo;
  const canNavigate = isReady && totalPages > 0;

  /* Rolagens: sem as setas dos lados nem o arraste; o teclado rola uma tela. */
  const isScrolling = isVertical || (format === "EPUB" && settings.epub.epubFlow === "scrolled");

  const { pageRef, turnPage, goToPrevious, goToNext, cancelTurn } = usePageTurn(
    controllerRef,
    pageInfo,
    direction,
    !isScrolling,
  );

  useReaderKeyboard({
    canNavigate,
    canZoom,
    direction,
    onPrevious: goToPrevious,
    onNext: goToNext,
    onZoomIn: settings.zoomIn,
    onZoomOut: settings.zoomOut,
    onResetZoom: settings.resetZoom,
    onEscape: exitImmersive,
  });

  /* Saltos pelo seletor de página, sumário ou marcadores (sem animação). */
  function goToPage(page: number) {
    cancelTurn();
    controllerRef.current?.goToPage?.(page);
    setIsNavigatorOpen(false);
  }

  function goToChapter(href: string) {
    cancelTurn();
    controllerRef.current?.goToChapter?.(href);
    setIsNavigatorOpen(false);
  }

  function goToLocator(target: string) {
    cancelTurn();
    controllerRef.current?.goToLocator(target);
    setIsBookmarksOpen(false);
  }

  /* "Salvar aqui": grava a posição atual mesmo que seja anterior à salva. */
  async function saveHere() {
    if (readerProgress) await forceSave(readerProgress);
  }

  /* Nome sugerido para um marcador novo. */
  const suggestedBookmarkName = isPaged
    ? `Página ${currentPage}`
    : pageInfo.chapterTitle || `Página ${currentPage}`;

  /* No EPUB o cabeçalho mostra o capítulo; nos demais, o título do livro. */
  const headerTitle = pageInfo.chapterTitle || title;

  const hasNavigator = isPaged ? totalPages > 0 : chapters.length > 0;

  return (
    <div
      data-reader-theme={theme}
      className="reader-shell relative flex w-full flex-col bg-darkest font-sans text-contrast transition-colors ease-[cubic-bezier(0.2,0.8,0.2,1)]"
    >
      <header
        className={[
          "reader-header relative z-10 flex shrink-0 items-center justify-between px-3 sm:px-5",
          chromeClassName,
        ].join(" ")}
      >
        <div className="flex shrink-0 items-center sm:gap-2">
          <ReaderBackLinks offline={offline} />
        </div>

        {/*
          * Celular: o título ocupa o espaço entre os botões (não cabe
          * centralizado na tela sem cobrir os ícones). A partir de sm,
          * fica centralizado de verdade.
          */}
        <h1 className="title-shelf min-w-0 flex-1 truncate px-2 text-center text-lg text-contrast/85 sm:pointer-events-none sm:absolute sm:left-1/2 sm:top-1/2 sm:max-w-[45%] sm:flex-none sm:-translate-x-1/2 sm:-translate-y-1/2 sm:px-0 sm:text-2xl">
          {headerTitle}
        </h1>

        <div className="flex shrink-0 items-center sm:gap-2">
          {!offline && (
            <Link
              href={`/library/${bookId}`}
              aria-label="Detalhes do livro"
              title="Detalhes do livro"
              className="flex h-10 w-10 items-center justify-center text-contrast/80 transition-colors hover:bg-contrast/10 hover:text-contrast"
            >
              <Info size={18} strokeWidth={2} />
            </Link>
          )}

          <HeaderActionWindow
            isOpen={isNavigatorOpen}
            onOpenChange={setIsNavigatorOpen}
            tour="reader-navigator"
            label={isPaged ? "Selecionar página" : "Sumário"}
            disabled={!hasNavigator}
            icon={<ListOrdered size={18} strokeWidth={2} />}
            buttonClassName="cursor-pointer"
            panelClassName={isPaged ? "sm:w-64" : "sm:w-80"}
          >
            <NavigatorPanel
              isPaged={isPaged}
              chapters={chapters}
              pageInfo={pageInfo}
              onGoToPage={goToPage}
              onGoToChapter={goToChapter}
            />
          </HeaderActionWindow>

          <HeaderActionWindow
            isOpen={isBookmarksOpen}
            onOpenChange={setIsBookmarksOpen}
            tour="reader-bookmarks"
            label="Marcadores"
            disabled={!canNavigate}
            icon={<BookmarkIcon size={18} strokeWidth={2} />}
            buttonClassName="cursor-pointer"
            panelClassName="sm:w-80"
          >
            <BookmarksPanel
              current={readerProgress}
              suggestedName={suggestedBookmarkName}
              saved={saved}
              bookmarks={bookmarks}
              onGo={goToLocator}
              onSaveHere={saveHere}
              onCreate={addBookmark}
              onRename={renameBookmark}
              onDelete={removeBookmark}
            />
          </HeaderActionWindow>

          <ReaderSettingsWindow
            isOpen={isSettingsOpen}
            onOpenChange={setIsSettingsOpen}
            settings={settings}
            canZoom={canZoom}
            kind={format === "EPUB" ? "epub" : hasPageLayout ? "pages" : null}
            stripParts={
              isVertical
                ? IMAGE_STRIP_PARTS
                : format === "EPUB" && settings.epub.epubFlow === "scrolled"
                  ? EPUB_STRIP_PARTS
                  : null
            }
          />

          {/* Celular: modo imersivo. A partir de sm: tela cheia do navegador. */}
          <button
            type="button"
            onClick={enterImmersive}
            aria-label="Tela cheia"
            title="Tela cheia"
            className="flex h-10 w-10 cursor-pointer items-center justify-center text-contrast/80 transition-colors hover:bg-contrast/10 hover:text-contrast sm:hidden"
          >
            <Expand size={18} strokeWidth={2} />
          </button>

          <FullscreenButton className="max-sm:hidden" />
        </div>
      </header>

      <main
        className={[
          "relative min-h-0 flex-1",
          isImmersive ? "reader-immersive" : "",
          isImmersive && isScrolling ? "reader-flush" : "",
        ].join(" ")}
        onClick={(event) => {
          if (isPageTap(event.target)) handleTap();
        }}
      >
        {isImmersive && (
          <button
            type="button"
            onClick={exitImmersive}
            aria-label="Sair da tela cheia"
            title="Sair da tela cheia"
            className={[
              "reader-immersive-exit absolute right-2 z-20 flex size-9 cursor-pointer items-center justify-center bg-darkest/60 text-contrast/60 backdrop-blur-sm transition duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] hover:text-contrast sm:hidden",
              controlsHidden ? "pointer-events-none opacity-0" : "",
            ].join(" ")}
          >
            <Minimize size={18} strokeWidth={2} />
          </button>
        )}

        {Engine ? (
          <ReaderNavigation
            arrowClassName={chromeClassName}
            vertical={isScrolling}
            direction={direction}
            onPrevious={goToPrevious}
            onNext={goToNext}
            previousDisabled={!canNavigate || pageInfo.atStart}
            nextDisabled={!canNavigate || pageInfo.atEnd}
          >
            <div ref={pageRef} className="h-full w-full">
              <Engine
                bookId={bookId}
                bookUrl={initialBookUrl}
                locator={readerProgress?.locator ?? locator}
                onReady={handleReady}
                onPageChange={setPageInfo}
                onProgressChange={setReaderProgress}
                onContentsChange={setChapters}
                onTurnPage={turnPage}
                onTap={handleTap}
                controlsHidden={controlsHidden}
                zoom={zoom}
                theme={theme}
                epub={settings.epub}
                pages={settings.pages}
                strip={settings.strip}
                direction={direction}
              />
            </div>
          </ReaderNavigation>
        ) : (
          <UnsupportedFormat bookId={bookId} format={format} />
        )}
      </main>

      <ReaderFooter
        hasEngine={Boolean(Engine)}
        pageInfo={pageInfo}
        direction={direction}
        showClock={settings.showClock}
        showSession={settings.showSession}
        showStreak={settings.showStreak}
        streak={streak}
        className={chromeClassName}
      />

      {/* Conta o tempo de leitura (leitor em uso + Sessão) para a sequência. */}
      <ReadingTracker trackReader={Boolean(Engine)} activityKey={pageInfo.currentPage} />

      {nextVolume && <NextVolumePrompt next={nextVolume} atEnd={canNavigate && pageInfo.atEnd} />}

      {settings.showSession && (
        <SessionFinishedNotice className="fixed left-1/2 top-[calc(4.5rem+env(safe-area-inset-top))] z-50 w-[min(28rem,calc(100vw-1rem))] -translate-x-1/2" />
      )}

      {settings.showStreak && (
        <StreakNotice
          initial={streak}
          className="fixed left-1/2 top-[calc(4.5rem+env(safe-area-inset-top))] z-50 w-[min(28rem,calc(100vw-1rem))] -translate-x-1/2"
        />
      )}
    </div>
  );
}
