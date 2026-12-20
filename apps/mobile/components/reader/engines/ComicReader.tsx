import { Image } from "expo-image";
import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, PanResponder, Pressable, ScrollView, View, type LayoutChangeEvent } from "react-native";
import Animated, { Easing, ReduceMotion, SlideInLeft, SlideInRight } from "react-native-reanimated";

import {
  COMIC_LOCATOR_PREFIX,
  getComicPage,
  nextSpreadPage,
  pagedPosition,
  pageTapZone,
  previousSpreadPage,
  SPREAD_MIN_WIDTH,
  spreadEnd,
  spreadStart,
} from "@rainbound/core/reading/readerRules";

import { usePageUri, useComicArchive } from "@/lib/reader/useComicArchive";
import type { ReaderEngineProps } from "@/lib/reader/types";
import { READER_COLORS } from "@/lib/reader/themes";

/* Arraste mínimo (px) para virar a página, e o quanto ele tem que ser mais de lado que de pé. */
const SWIPE_DISTANCE = 40;
const SWIPE_RATIO = 1.5;
/* Pinça: até quanto amplia por cima do zoom das configurações. */
const MAX_PINCH = 4;
const TURN = { duration: 220, easing: Easing.bezier(0.2, 0.8, 0.2, 1) };

type Size = { width: number; height: number };

/*
 * CBZ paginado: uma página, ou duas lado a lado com o iPad deitado ("Duas se
 * couber"), no ajuste escolhido (página inteira, largura ou altura) e com o
 * zoom das configurações (no iOS, a mesma rolagem anda para os lados quando a
 * página fica mais larga que a tela). Vira tocando nas bordas ou arrastando para o lado;
 * a pinça amplia na hora (o zoom do próprio iOS) e, ampliada, o arraste
 * passeia pela página. Mesmo locator do site (`cbz-page:N`). Na rolagem (e no
 * webtoon), o leitor usa o WebtoonReader.
 */
export default function ComicReader({
  book,
  fileUri,
  locator,
  onReady,
  onPageChange,
  onProgressChange,
  onTap,
  onActivity,
  onError,
  zoom,
  theme,
  pages,
  direction,
}: ReaderEngineProps) {
  const archive = useComicArchive(book, fileUri, onError);
  const totalPages = archive?.pageCount ?? 0;
  const [pageNumber, setPageNumber] = useState(() => getComicPage(locator));
  const [area, setArea] = useState<Size>({ width: 0, height: 0 });
  /* Proporção (altura / largura) de cada página já carregada. */
  const [ratios, setRatios] = useState<Record<number, number>>({});
  const [pinched, setPinched] = useState(false);
  const [turnedForward, setTurnedForward] = useState(true);

  const twoPages = pages.spread === "auto" && area.width >= SPREAD_MIN_WIDTH && area.width > area.height && totalPages > 1;
  const start = spreadStart(Math.min(pageNumber, Math.max(totalPages, 1)), twoPages);
  const end = spreadEnd(start, twoPages, totalPages);

  const layoutRef = useRef({ twoPages, totalPages, direction, pinched, fit: pages.fit });
  const callbacksRef = useRef({ onReady, onPageChange, onProgressChange, onTap, onActivity });

  useEffect(() => {
    layoutRef.current = { twoPages, totalPages, direction, pinched, fit: pages.fit };
    callbacksRef.current = { onReady, onPageChange, onProgressChange, onTap, onActivity };
  });

  /* Passos criados uma vez (lidos pelos controles do leitor e pelos gestos). */
  const steps = useMemo(() => {
    const go = (forward: boolean) => {
      const { twoPages, totalPages } = layoutRef.current;

      setTurnedForward(forward);
      setPageNumber((page) => (forward ? nextSpreadPage(page, twoPages, totalPages) : previousSpreadPage(page, twoPages)));
      callbacksRef.current.onActivity();
    };

    return { next: () => go(true), previous: () => go(false) };
  }, []);

  useEffect(() => {
    if (!totalPages) return;

    const clamp = (page: number) => Math.min(Math.max(page, 1), totalPages);

    callbacksRef.current.onReady({
      previous: steps.previous,
      next: steps.next,
      goToPage: (page) => setPageNumber(clamp(page)),
      goToLocator: (target) => setPageNumber(clamp(getComicPage(target))),
    });

    setPageNumber((page) => clamp(page));
  }, [totalPages, steps]);

  useEffect(() => {
    if (!totalPages || start > totalPages) return;

    const { pageInfo, progress } = pagedPosition(start, end, totalPages, COMIC_LOCATOR_PREFIX);

    callbacksRef.current.onPageChange(pageInfo);
    callbacksRef.current.onProgressChange(progress);
  }, [start, end, totalPages]);

  /* Página nova começa sem a pinça. */
  useEffect(() => setPinched(false), [start]);

  // eslint-disable-next-line react-hooks/refs -- os handlers do PanResponder só leem as refs no gesto, nunca ao renderizar
  const [swipe] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, { dx, dy }) => {
        const { pinched, fit } = layoutRef.current;

        return !pinched && fit === "page" && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * SWIPE_RATIO;
      },
      onPanResponderRelease: (_, { dx }) => {
        if (Math.abs(dx) < SWIPE_DISTANCE) return;

        /* Direita para a esquerda (mangá): arrastar para a direita avança. */
        const forward = layoutRef.current.direction === "rtl" ? dx > 0 : dx < 0;

        if (forward) steps.next();
        else steps.previous();
      },
    }),
  );

  const showFirst = usePageUri(archive, start - 1);
  const showSecond = usePageUri(archive, end > start ? end - 1 : -1);
  /* Já tira do zip a próxima dupla, para a virada não esperar. */
  usePageUri(archive, end);
  usePageUri(archive, end + 1 < totalPages && twoPages ? end + 1 : -1);

  const colors = READER_COLORS[theme];

  if (!archive || !showFirst || (end > start && !showSecond)) {
    return (
      <View className="flex-1 items-center justify-center" style={{ backgroundColor: colors.page }} onLayout={(event) => setArea(event.nativeEvent.layout)}>
        <ActivityIndicator color={colors.text} />
      </View>
    );
  }

  const shown = end > start ? [{ page: start, uri: showFirst }, { page: end, uri: showSecond! }] : [{ page: start, uri: showFirst }];
  /* Direita para a esquerda: a primeira página da dupla fica à direita. */
  const ordered = direction === "rtl" ? [...shown].reverse() : shown;
  const slots = ordered.length;
  const fit = pages.fit;

  /* Tamanho de cada página no ajuste escolhido, com o zoom das configurações por cima. */
  function pageSize(page: number): Size {
    const ratio = ratios[page] ?? 1.5;
    const slotWidth = area.width / slots;

    if (fit === "width") return { width: slotWidth * zoom, height: slotWidth * zoom * ratio };
    if (fit === "height") return { width: (area.height * zoom) / ratio, height: area.height * zoom };

    const width = Math.min(slotWidth, area.height / ratio) * zoom;

    return { width, height: width * ratio };
  }

  const sizes = ordered.map(({ page }) => pageSize(page));
  const contentWidth = Math.max(area.width, sizes.reduce((sum, size) => sum + size.width, 0));
  const contentHeight = Math.max(area.height, ...sizes.map((size) => size.height));
  const canScroll = pinched || contentWidth > area.width + 1 || contentHeight > area.height + 1;

  const entering = (turnedForward === (direction === "ltr") ? SlideInRight : SlideInLeft).duration(TURN.duration).easing(TURN.easing).reduceMotion(ReduceMotion.System);

  return (
    <View className="flex-1" style={{ backgroundColor: colors.page }} onLayout={(event: LayoutChangeEvent) => setArea(event.nativeEvent.layout)} {...swipe.panHandlers}>
      <ScrollView
        key={start}
        directionalLockEnabled={false}
        maximumZoomScale={MAX_PINCH}
        minimumZoomScale={1}
        bouncesZoom
        bounces={canScroll}
        scrollEnabled={canScroll}
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        onScroll={(event) => {
          const scale = event.nativeEvent.zoomScale ?? 1;

          if (scale > 1.01 !== pinched) setPinched(scale > 1.01);
          onActivity();
        }}
        scrollEventThrottle={64}
        contentContainerStyle={{ minWidth: area.width, minHeight: area.height }}
      >
          <Pressable
            accessibilityLabel={`Página ${start} de ${totalPages}`}
            onPress={(event) => {
              const zone = pageTapZone(event.nativeEvent.pageX, area.width, direction);

              if (zone === "next") steps.next();
              else if (zone === "previous") steps.previous();
              else onTap();
            }}
          >
            <Animated.View entering={entering} style={{ width: contentWidth, height: contentHeight, flexDirection: "row", alignItems: "center", justifyContent: "center" }}>
              {ordered.map(({ page, uri }, index) => (
                <Image
                  key={page}
                  source={{ uri }}
                  style={sizes[index]}
                  contentFit="contain"
                  contentPosition={slots === 2 ? (index === 0 ? "right" : "left") : "center"}
                  accessibilityLabel={`Página ${page} de ${totalPages}`}
                  onLoad={(event) => {
                    const ratio = event.source.height / event.source.width;

                    if (Number.isFinite(ratio) && ratio > 0 && ratios[page] !== ratio) setRatios((current) => ({ ...current, [page]: ratio }));
                  }}
                />
              ))}
            </Animated.View>
          </Pressable>
      </ScrollView>
    </View>
  );
}
