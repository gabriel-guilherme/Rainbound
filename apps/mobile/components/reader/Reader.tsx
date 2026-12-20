import { router } from "expo-router";
import { ArrowLeft, Bookmark as BookmarkIcon, Info, ListOrdered, Pause, Play, Settings } from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeIn, FadeOut, ReduceMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { ContentType, FileFormat } from "@rainbound/core/common/enums";
import type { ReaderView } from "@rainbound/core/pages/contracts";
import type { ReaderPreferences } from "@rainbound/core/preferences/rules";
import type { Bookmark, ReaderProgress } from "@rainbound/core/reading/readerData";
import { getReadingDirection, type Chapter, type PageInfo } from "@rainbound/core/reading/readerRules";

import StreakSheet, { type SheetView } from "@/components/reading-streak/StreakSheet";
import type { BookFileInfo } from "@/lib/reader/bookFile";
import { alpha, READER_COLORS } from "@/lib/reader/themes";
import type { ReaderController, ReaderEngineProps } from "@/lib/reader/types";
import { useBookmarks } from "@/lib/reader/useBookmarks";
import { useReaderProgress } from "@/lib/reader/useReaderProgress";
import { useReaderSettings } from "@/lib/reader/useReaderSettings";
import { closeReader, markReaderActivity, openReader } from "@/lib/streak/store";

import ComicReader from "./engines/ComicReader";
import WebEngine from "./engines/WebEngine";
import WebtoonReader from "./engines/WebtoonReader";
import NextVolumePrompt from "./NextVolumePrompt";
import BookmarksSheet from "./panels/BookmarksSheet";
import NavigatorSheet from "./panels/NavigatorSheet";
import SettingsSheet from "./panels/SettingsSheet";
import ReaderFooter from "./ReaderFooter";

type NextVolume = NonNullable<ReaderView["nextVolume"]>;

const INITIAL_PAGE: PageInfo = { currentPage: 1, totalPages: 0, progress: 0, atStart: true, atEnd: false, chapterTitle: "" };

type Panel = "navigator" | "bookmarks" | "settings" | SheetView | null;

/*
 * O leitor, com o mesmo invólucro do site no celular: cabeçalho (voltar,
 * título ou capítulo, detalhes, sumário ou páginas, marcadores,
 * configurações) e rodapé (hora, página, sequência e sessão). Um toque no
 * meio da página esconde e mostra os dois; eles passam
 * por cima do livro, para a área dele não mudar (o EPUB repaginaria a cada
 * toque). O motor do formato: CBZ e webtoon nativos; EPUB e PDF na WebView. Tudo que
 * vai para o motor fica estável entre renderizações: o motor reabriria o
 * livro.
 */
export default function Reader({
  book,
  fileUri,
  title,
  format,
  type,
  savedProgress,
  bookmarks: initialBookmarks,
  preferences,
  nextVolume,
}: {
  book: BookFileInfo;
  fileUri: string;
  title: string;
  format: FileFormat;
  type: ContentType;
  savedProgress: ReaderProgress | null;
  bookmarks: Bookmark[];
  preferences: ReaderPreferences | null;
  nextVolume: NextVolume | null;
}) {
  const insets = useSafeAreaInsets();
  const isWebtoon = format === "CBZ" && type === "WEBTOON";
  const settings = useReaderSettings(format, preferences, isWebtoon);
  const colors = READER_COLORS[settings.theme];
  const hasPageLayout = format === "PDF" || format === "CBZ";
  const isPaged = hasPageLayout;
  const direction = getReadingDirection(type, format, hasPageLayout ? settings.pages.direction : "auto");
  const scrolling = hasPageLayout ? settings.pages.flow === "scrolled" : settings.epub.epubFlow === "scrolled";

  const controllerRef = useRef<ReaderController | null>(null);
  const [initialLocator] = useState(savedProgress?.locator ?? null);
  const [pageInfo, setPageInfo] = useState<PageInfo>(INITIAL_PAGE);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [progress, setProgress] = useState<ReaderProgress | null>(null);
  const [ready, setReady] = useState(false);
  const [panel, setPanel] = useState<Panel>(null);
  const [autoScroll, setAutoScroll] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const { saved, forceSave } = useReaderProgress(book.id, progress, savedProgress);
  const { bookmarks, addBookmark, renameBookmark, removeBookmark } = useBookmarks(book.id, initialBookmarks, progress);

  /* O leitor aberto conta para a sequência, como no site. */
  useEffect(() => {
    openReader();
    return () => closeReader();
  }, []);

  const [chrome, setChrome] = useState(true);


  const handleReady = useCallback((controller: ReaderController) => {
    controllerRef.current = controller;
    setReady(true);
  }, []);

  /* Toque no meio da página: esconde ou mostra o cabeçalho e o rodapé (as bordas viram a página, no motor). */
  const handleTap = useCallback(() => {
    markReaderActivity();
    setAutoScroll(false);
    setChrome((value) => !value);
  }, []);

  const handleActivity = useCallback(() => markReaderActivity(), []);
  const handleError = useCallback((message: string) => setError(message), []);
  const stopAutoScroll = useCallback(() => setAutoScroll(false), []);

  function closePanel() {
    setPanel(null);
  }

  const engineProps: ReaderEngineProps = {
    book,
    fileUri,
    locator: progress?.locator ?? initialLocator,
    onReady: handleReady,
    onPageChange: setPageInfo,
    onProgressChange: setProgress,
    onContentsChange: setChapters,
    onTap: handleTap,
    onActivity: handleActivity,
    onError: handleError,
    onAutoScrollStop: stopAutoScroll,
    zoom: settings.zoom,
    theme: settings.theme,
    epub: settings.epub,
    pages: settings.pages,
    strip: settings.strip,
    direction,
    autoScroll,
  };

  const engineKey = `${format}-${attempt}`;
  const engine =
    format === "CBZ" ? (
      scrolling ? (
        <WebtoonReader key={`${engineKey}-scroll`} {...engineProps} />
      ) : (
        <ComicReader key={`${engineKey}-pages`} {...engineProps} />
      )
    ) : (
      <WebEngine key={engineKey} kind={format === "EPUB" ? "epub" : "pdf"} {...engineProps} />
    );

  const headerTitle = pageInfo.chapterTitle || title;
  const hasNavigator = isPaged ? pageInfo.totalPages > 0 : chapters.length > 0;
  const icon = alpha(colors.text, 0.8);
  const fade = { entering: FadeIn.duration(180).reduceMotion(ReduceMotion.System), exiting: FadeOut.duration(180).reduceMotion(ReduceMotion.System) };
  /* Acima do rodapé, quando ele está na tela. */
  const floatBottom = insets.bottom + (chrome ? 40 : 0) + 16;

  return (
    <View className="flex-1" style={{ backgroundColor: colors.page }}>
      {chrome && (
        <Animated.View
          {...fade}
          className="absolute inset-x-0 top-0 z-10 flex-row items-center px-3"
          style={{
            paddingTop: insets.top,
            height: insets.top + 64,
            backgroundColor: colors.page,
            shadowColor: "#000",
            shadowOpacity: colors.shadow,
            shadowRadius: 6,
            shadowOffset: { width: 0, height: 6 },
            elevation: 6,
          }}
        >
          <HeaderButton label="Voltar" onPress={() => router.back()}>
            <ArrowLeft size={18} strokeWidth={2} color={icon} />
          </HeaderButton>
          <Text numberOfLines={1} className="flex-1 px-2 text-center font-display text-lg uppercase" style={{ color: alpha(colors.text, 0.85) }}>
            {headerTitle}
          </Text>
          <HeaderButton label="Detalhes do livro" onPress={() => router.push({ pathname: "/livro/[id]", params: { id: String(book.id) } })}>
            <Info size={18} strokeWidth={2} color={icon} />
          </HeaderButton>
          <HeaderButton label={isPaged ? "Selecionar página" : "Sumário"} disabled={!hasNavigator} onPress={() => setPanel("navigator")}>
            <ListOrdered size={18} strokeWidth={2} color={icon} />
          </HeaderButton>
          <HeaderButton label="Marcadores" disabled={!ready} onPress={() => setPanel("bookmarks")}>
            <BookmarkIcon size={18} strokeWidth={2} color={icon} />
          </HeaderButton>
          <HeaderButton label="Configurações do leitor" onPress={() => setPanel("settings")}>
            <Settings size={18} strokeWidth={2} color={icon} />
          </HeaderButton>
        </Animated.View>
      )}

      {error ? (
        <View className="flex-1 items-center justify-center gap-4 px-8">
          <Text className="text-center font-display text-2xl uppercase" style={{ color: colors.text }}>
            Não foi possível abrir o livro
          </Text>
          <Text className="text-center font-sans text-base" style={{ color: alpha(colors.text, 0.75) }}>
            {error}
          </Text>
          <View className="flex-row gap-3">
            <ReaderTextButton
              label="Tentar de novo"
              color={colors.text}
              onPress={() => {
                setError(null);
                setReady(false);
                setAttempt((value) => value + 1);
              }}
            />
            <ReaderTextButton label="Voltar" color={colors.text} onPress={() => router.back()} />
          </View>
        </View>
      ) : (
        <View className="flex-1" style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}>
          {engine}
        </View>
      )}

      {chrome && (
        <Animated.View {...fade} className="absolute inset-x-0 bottom-0 border-t" style={{ paddingBottom: insets.bottom, borderColor: alpha(colors.text, 0.1), backgroundColor: colors.page }}>
          <ReaderFooter
            pageInfo={error ? { ...pageInfo, totalPages: 0 } : pageInfo}
            direction={direction}
            colors={colors}
            showClock={settings.showClock}
            showSession={settings.showSession}
            showStreak={settings.showStreak}
            onStreak={() => setPanel("overview")}
            onSession={() => setPanel("session")}
          />
        </Animated.View>
      )}

      {/* Rolagem automática: só nas rolagens (webtoon, CBZ, PDF e EPUB em rolagem). */}
      {scrolling && ready && !error && (
        <FloatingButton
          label={autoScroll ? "Pausar a rolagem automática" : "Rolagem automática"}
          colors={colors}
          active={autoScroll}
          hidden={!chrome && !autoScroll}
          onPress={() => {
            markReaderActivity();
            setAutoScroll((value) => !value);
          }}
          style={{ bottom: floatBottom, right: 20, width: 44, height: 44 }}
        >
          {autoScroll ? <Pause size={18} color={colors.bar} /> : <Play size={18} color={alpha(colors.text, 0.8)} />}
        </FloatingButton>
      )}

      {nextVolume && <NextVolumePrompt next={nextVolume} atEnd={ready && pageInfo.atEnd} bottom={floatBottom} />}

      <NavigatorSheet
        visible={panel === "navigator"}
        onClose={closePanel}
        isPaged={isPaged}
        chapters={chapters}
        pageInfo={pageInfo}
        onGoToPage={(page) => {
          controllerRef.current?.goToPage?.(page);
          closePanel();
        }}
        onGoToChapter={(href) => {
          controllerRef.current?.goToChapter?.(href);
          closePanel();
        }}
      />

      <BookmarksSheet
        visible={panel === "bookmarks"}
        onClose={closePanel}
        current={progress}
        saved={saved}
        suggestedName={isPaged ? `Página ${pageInfo.currentPage}` : pageInfo.chapterTitle || `Página ${pageInfo.currentPage}`}
        bookmarks={bookmarks}
        onGo={(locator) => {
          controllerRef.current?.goToLocator(locator);
          closePanel();
        }}
        onSaveHere={async () => {
          if (progress) await forceSave(progress);
        }}
        onCreate={addBookmark}
        onRename={renameBookmark}
        onDelete={removeBookmark}
      />

      <SettingsSheet visible={panel === "settings"} onClose={closePanel} settings={settings} format={format} hasPageLayout={hasPageLayout} scrolling={scrolling} />

      <StreakSheet visible={panel === "overview" || panel === "session" || panel === "goal"} onClose={closePanel} bookTitle={title} startOn={panel === "session" || panel === "goal" ? panel : "overview"} />
    </View>
  );
}

function HeaderButton({ label, disabled = false, onPress, children }: { label: string; disabled?: boolean; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className="h-10 w-10 items-center justify-center active:opacity-60"
      style={{ opacity: disabled ? 0.35 : 1 }}
    >
      {children}
    </Pressable>
  );
}

/* Botão por cima da leitura (sair da tela cheia, play da rolagem automática), como os do site. */
function FloatingButton({
  label,
  colors,
  hidden,
  active = false,
  onPress,
  style,
  children,
}: {
  label: string;
  colors: (typeof READER_COLORS)[keyof typeof READER_COLORS];
  hidden: boolean;
  active?: boolean;
  onPress: () => void;
  style: { top?: number; bottom?: number; right: number; width: number; height: number };
  children: React.ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      pointerEvents={hidden ? "none" : "auto"}
      className="absolute items-center justify-center border"
      style={{
        ...style,
        opacity: hidden ? 0 : 1,
        borderColor: active ? colors.text : alpha(colors.text, 0.15),
        backgroundColor: active ? colors.text : alpha(colors.page, 0.7),
      }}
    >
      {children}
    </Pressable>
  );
}

function ReaderTextButton({ label, color, onPress }: { label: string; color: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="h-12 justify-center border-2 px-5 active:opacity-70" style={{ borderColor: color }}>
      <Text className="font-display text-xl uppercase" style={{ color }}>
        {label}
      </Text>
    </Pressable>
  );
}
