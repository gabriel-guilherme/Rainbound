import { Image } from "expo-image";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";

import { AUTO_SCROLL_PX_PER_SECOND, STRIP_GAP_PX } from "@rainbound/core/preferences/readerOptions";
import { COMIC_LOCATOR_PREFIX, getComicPage, SCROLL_READING_LINE, SCROLL_STEP, scrolledPosition } from "@rainbound/core/reading/readerRules";

import type { ComicArchive } from "@/lib/reader/comicArchive";
import { READER_COLORS } from "@/lib/reader/themes";
import type { ReaderEngineProps } from "@/lib/reader/types";
import { useComicArchive, usePageUri } from "@/lib/reader/useComicArchive";

/* Largura da tira com zoom 100% (a mesma do site; no celular, a tela já é mais estreita). */
const STRIP_WIDTH = 720;
/* Proporção (altura / largura) suposta antes de a página carregar. */
const DEFAULT_RATIO = 1.4;

/*
 * CBZ em rolagem (webtoon e quadrinhos com "Rolagem"): páginas uma embaixo
 * da outra, com a largura da tira, o espaço entre as páginas e a rolagem
 * automática. Só as páginas perto da tela saem do zip e ficam montadas.
 * Mesmo locator do site (`cbz-page:N`) e a mesma regra de página atual (a
 * que passa pela linha de leitura).
 */
export default function WebtoonReader({
  book,
  fileUri,
  locator,
  onReady,
  onPageChange,
  onProgressChange,
  onTap,
  onActivity,
  onError,
  onAutoScrollStop,
  zoom,
  theme,
  strip,
  autoScroll,
}: ReaderEngineProps) {
  const archive = useComicArchive(book, fileUri, onError);
  const totalPages = archive?.pageCount ?? 0;
  const [initialPage] = useState(() => getComicPage(locator));
  const [area, setArea] = useState({ width: 0, height: 0 });
  const [ratios, setRatios] = useState<Record<number, number>>({});
  const listRef = useRef<FlatList<number>>(null);
  const offsetRef = useRef(0);
  const [position, setPosition] = useState({ page: initialPage, atTop: true, atBottom: false });

  const width = Math.min(area.width, (strip.stripWidth === "full" ? area.width : STRIP_WIDTH) * zoom);
  const gap = STRIP_GAP_PX[strip.stripGap];

  /* Topo e altura de cada página (as que ainda não carregaram, pela proporção suposta). */
  const layout = useMemo(() => {
    const offsets: number[] = [];
    const heights: number[] = [];
    let top = 0;

    for (let index = 0; index < totalPages; index += 1) {
      const height = width * (ratios[index] ?? DEFAULT_RATIO);

      offsets.push(top);
      heights.push(height);
      top += height + gap;
    }

    return { offsets, heights, total: top };
  }, [totalPages, width, ratios, gap]);

  const layoutRef = useRef(layout);
  const areaRef = useRef(area);
  const callbacksRef = useRef({ onReady, onPageChange, onProgressChange, onActivity, onAutoScrollStop });

  useEffect(() => {
    layoutRef.current = layout;
    areaRef.current = area;
    callbacksRef.current = { onReady, onPageChange, onProgressChange, onActivity, onAutoScrollStop };
  });

  const measure = useCallback(() => {
    const { offsets, total } = layoutRef.current;
    const { height } = areaRef.current;
    const y = offsetRef.current;
    const line = y + height * SCROLL_READING_LINE;
    let page = 1;

    for (let index = 0; index < offsets.length && offsets[index] <= line; index += 1) page = index + 1;

    const next = { page, atTop: y <= 4, atBottom: y + height >= total - 4 };

    setPosition((previous) => (previous.page === next.page && previous.atTop === next.atTop && previous.atBottom === next.atBottom ? previous : next));
  }, []);

  const scrollTo = useCallback((offset: number, animated: boolean) => {
    listRef.current?.scrollToOffset({ offset: Math.max(0, offset), animated });
  }, []);

  useEffect(() => {
    if (!totalPages) return;

    const step = (sign: 1 | -1) => scrollTo(offsetRef.current + sign * areaRef.current.height * SCROLL_STEP, true);
    const toPage = (page: number) => scrollTo(layoutRef.current.offsets[Math.min(Math.max(page, 1), totalPages) - 1] ?? 0, false);

    callbacksRef.current.onReady({
      previous: () => step(-1),
      next: () => step(1),
      goToPage: toPage,
      goToLocator: (target) => toPage(getComicPage(target)),
    });
  }, [totalPages, scrollTo]);

  useEffect(() => {
    if (!totalPages) return;

    const { pageInfo, progress } = scrolledPosition(position.page, totalPages, position.atTop, position.atBottom, COMIC_LOCATOR_PREFIX);

    callbacksRef.current.onPageChange(pageInfo);
    callbacksRef.current.onProgressChange(progress);
  }, [position, totalPages]);

  /* Rolagem automática: anda a cada quadro; arrastar ou chegar ao fim para. */
  useEffect(() => {
    if (!autoScroll || !totalPages) return;

    const speed = AUTO_SCROLL_PX_PER_SECOND[strip.autoScrollSpeed];
    let frame = 0;
    let last = Date.now();

    const tick = () => {
      const now = Date.now();
      const next = offsetRef.current + (speed * (now - last)) / 1000;

      last = now;

      if (next + areaRef.current.height >= layoutRef.current.total) {
        callbacksRef.current.onAutoScrollStop?.();
        return;
      }

      offsetRef.current = next;
      scrollTo(next, false);
      callbacksRef.current.onActivity();
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frame);
  }, [autoScroll, totalPages, strip.autoScrollSpeed, scrollTo]);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      offsetRef.current = event.nativeEvent.contentOffset.y;
      measure();
    },
    [measure],
  );

  const handleRatio = useCallback((index: number, ratio: number) => {
    setRatios((current) => (current[index] === ratio ? current : { ...current, [index]: ratio }));
  }, []);

  const colors = READER_COLORS[theme];
  const data = useMemo(() => Array.from({ length: totalPages }, (_, index) => index), [totalPages]);

  return (
    <View className="flex-1" style={{ backgroundColor: colors.page }} onLayout={(event) => setArea(event.nativeEvent.layout)}>
      {!archive || area.width === 0 ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={colors.text} />
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={data}
          keyExtractor={String}
          initialScrollIndex={Math.min(initialPage, totalPages) - 1}
          getItemLayout={(_, index) => ({ length: layout.heights[index] + gap, offset: layout.offsets[index], index })}
          maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
          windowSize={5}
          initialNumToRender={3}
          maxToRenderPerBatch={3}
          showsVerticalScrollIndicator={false}
          onScroll={handleScroll}
          scrollEventThrottle={32}
          onScrollBeginDrag={() => {
            onActivity();
            if (autoScroll) onAutoScrollStop?.();
          }}
          contentContainerStyle={{ alignItems: "center" }}
          renderItem={({ item }) => (
            <WebtoonPage archive={archive} index={item} width={width} height={layout.heights[item]} gap={gap} total={totalPages} onRatio={handleRatio} onPress={onTap} textColor={colors.text} />
          )}
        />
      )}
    </View>
  );
}

const WebtoonPage = memo(function WebtoonPage({
  archive,
  index,
  width,
  height,
  gap,
  total,
  onRatio,
  onPress,
  textColor,
}: {
  archive: ComicArchive;
  index: number;
  width: number;
  height: number;
  gap: number;
  total: number;
  onRatio: (index: number, ratio: number) => void;
  onPress: () => void;
  textColor: string;
}) {
  const uri = usePageUri(archive, index);

  return (
    <Pressable onPress={onPress} accessibilityLabel={`Página ${index + 1} de ${total}`} style={{ width, height, marginBottom: gap }}>
      {uri ? (
        <Image
          source={{ uri }}
          style={{ width, height }}
          contentFit="fill"
          onLoad={(event) => {
            const ratio = event.source.height / event.source.width;

            if (Number.isFinite(ratio) && ratio > 0) onRatio(index, ratio);
          }}
        />
      ) : (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={textColor} />
        </View>
      )}
    </Pressable>
  );
});
