import { useNavigation, useScrollToTop } from "expo-router";
import { useEffect, useMemo, useRef, useState, type ReactElement } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { buildShelfGroups } from "@rainbound/core/shelves/groups";
import { shelfTitleColor } from "@rainbound/core/shelves/rules";
import { filterSeries } from "@rainbound/core/series/rules";
import type { SpineBook } from "@rainbound/core/books/spine";

import LoadingScreen from "@/components/common/LoadingScreen";
import BookSheet from "@/components/books/BookSheet";
import CoverGrid from "@/components/library/CoverGrid";
import FilterSheet from "@/components/library/FilterSheet";
import LibraryHeader from "@/components/library/LibraryHeader";
import LibraryTabs from "@/components/library/LibraryTabs";
import LibraryToolbar from "@/components/library/LibraryToolbar";
import SelectionActions from "@/components/library/SelectionActions";
import SelectionBar from "@/components/library/SelectionBar";
import SeriesCard from "@/components/library/SeriesCard";
import ShelfRow from "@/components/library/ShelfRow";
import SpineCase from "@/components/library/SpineCase";
import { useCoverPages, useLibraryContext, useSeriesList, useSpines, useStorage } from "@/lib/library/queries";
import { useBookSelection } from "@/lib/library/selection";
import type { LibrarySpine } from "@/lib/library/types";
import { useLibraryState } from "@/lib/library/useLibraryState";
import { TAB_BAR_STYLE } from "@/theme/tabBar";

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

/* Lista vazia: com filtro, oferece limpar; sem nenhum livro, aponta o cadastro. */
function EmptyNote({ filtered, onClear }: { filtered: boolean; onClear: () => void }) {
  return (
    <View className="mx-4 items-center gap-3 border-b-[12px] border-plank bg-primary/40 px-5 py-12">
      <Text className="text-center font-display text-2xl uppercase text-contrast/80">
        {filtered ? "Nada com esses filtros" : "Sua estante ainda está vazia"}
      </Text>
      {filtered ? (
        <Pressable onPress={onClear} className="h-11 justify-center px-2">
          <Text className="font-sans text-sm text-interaction">Limpar filtros</Text>
        </Pressable>
      ) : (
        <Text className="text-center font-sans text-sm text-contrast/75">Cadastre o primeiro livro pelo botão + (abre o site).</Text>
      )}
    </View>
  );
}

/*
 * A estante do app (etapa 2, mockups no canvas da etapa): o cabeçalho, as
 * abas (as mesmas do site, pelo core) e, embaixo, a visão que o core
 * escolhe: em Todas, uma tábua por prateleira, rolando de lado; numa aba ou
 * prateleira, a estante cheia (lombadas) ou a grade de capas, com rolagem
 * infinita; na aba Séries, os cartões das séries. Tocar num livro abre a
 * gaveta; segurar liga a seleção em massa (as abas dão lugar às ações).
 * Tocar de novo na aba Estante volta ao topo.
 */
export default function LibraryScreen() {
  const navigation = useNavigation();
  const context = useLibraryContext();
  const storage = useStorage();
  const { choices, resolved, update, clearFilters } = useLibraryState(context.data);
  const selection = useBookSelection();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [openBookId, setOpenBookId] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const listRef = useRef<FlatList<unknown>>(null);

  useScrollToTop(listRef);

  const state = resolved?.state;
  const mode = state?.mode;
  const view = choices?.view ?? "spines";
  const filters = state?.bookFilters ?? {};

  const spines = useSpines(filters, mode === "overview" || (mode === "books" && view === "spines"));
  const covers = useCoverPages(filters, mode === "books" && view === "covers");
  const series = useSeriesList(mode === "series");

  /* Na seleção, as ações ficam no pé, no lugar das abas. */
  useEffect(() => {
    navigation.setOptions({ tabBarStyle: selection.active ? { display: "none" } : TAB_BAR_STYLE });
  }, [navigation, selection.active]);

  /* Trocar de aba ou de filtro limpa a seleção (o que está na tela é outro). */
  const filtersKey = JSON.stringify([choices?.tab, filters]);
  const [shownKey, setShownKey] = useState(filtersKey);

  if (filtersKey !== shownKey) {
    setShownKey(filtersKey);
    selection.clear();
  }

  const coverBooks = useMemo(() => covers.data?.pages.flatMap((page) => page.books) ?? [], [covers.data]);
  const books: LibrarySpine[] = mode === "books" && view === "covers" ? coverBooks : (spines.data ?? []);
  const openBook = openBookId !== null ? (books.find((book) => book.id === openBookId) ?? null) : null;

  const groups = useMemo(() => {
    if (!context.data || !state || mode !== "overview") return [];

    const summaries = context.data.shelves.map(({ id, name, description, color }) => ({ id, name, description, color }));

    return buildShelfGroups({
      books: spines.data ?? [],
      shelves: summaries,
      layout: context.data.library.shelfLayout,
      linkParams: state.linkParams,
      isFiltered: state.isFiltered,
    }).filter((group) => group.total > 0 || group.emptyShelf);
  }, [context.data, state, mode, spines.data]);

  const shownSeries = useMemo(
    () => filterSeries(series.data ?? [], { q: state?.q, status: state?.status }),
    [series.data, state?.q, state?.status],
  );

  if (!context.data || !choices || !resolved || !state) return <LoadingScreen />;

  const ctx = context.data;
  const total =
    mode === "series"
      ? plural(shownSeries.length, "série", "séries")
      : mode === "books" && view === "covers"
        ? plural(covers.data?.pages[0]?.total ?? 0, "item", "itens")
        : plural(books.length, "item", "itens");

  function openShelfTab(key: string) {
    update({ tab: key });
  }

  function onOpen(book: SpineBook) {
    setOpenBookId(book.id);
  }

  const header: ReactElement = (
    <View className="gap-3.5 pb-4 pt-2">
      <LibraryHeader count={total} storage={storage.data} />
      <LibraryTabs tabs={resolved.tabs} onSelect={openShelfTab} />
      {selection.active ? (
        <SelectionBar
          count={selection.ids.size}
          allMarked={books.length > 0 && books.every((book) => selection.ids.has(book.id))}
          onToggleAll={() =>
            books.every((book) => selection.ids.has(book.id)) ? selection.clear() : selection.setAll(books.map((book) => book.id))
          }
          onDone={selection.stop}
        />
      ) : (
        <LibraryToolbar
          q={choices.q}
          status={choices.status}
          hideSeries={state.hasSeries && mode !== "series" ? choices.hideSeries : false}
          onSearch={(q) => update({ q })}
          onOpenFilters={() => setFiltersOpen(true)}
          onClearStatus={() => update({ status: null })}
          onClearHideSeries={() => update({ hideSeries: false })}
        />
      )}
      {state.shelf && (
        <View className="gap-1 px-4">
          <Text className="font-display text-[28px] uppercase leading-none" style={{ color: shelfTitleColor(state.shelf.color) }}>
            {state.shelf.name}
          </Text>
          {state.shelf.description ? <Text className="font-sans text-sm text-contrast/75">{state.shelf.description}</Text> : null}
        </View>
      )}
      {notice ? (
        <Text accessibilityLiveRegion="polite" className="px-4 font-sans text-sm text-status-read">
          {notice}
        </Text>
      ) : null}
    </View>
  );

  const empty = <EmptyNote filtered={state.isFiltered} onClear={clearFilters} />;

  let content: ReactElement;

  if (mode === "series") {
    content = (
      <FlatList
        ref={listRef as never}
        data={shownSeries}
        keyExtractor={(item) => String(item.id)}
        ListHeaderComponent={header}
        ListEmptyComponent={series.isPending ? undefined : empty}
        contentContainerClassName="gap-4 pb-10"
        renderItem={({ item }) => (
          <View className="px-4">
            <SeriesCard series={item} />
          </View>
        )}
      />
    );
  } else if (mode === "overview") {
    content = (
      <FlatList
        ref={listRef as never}
        data={groups}
        keyExtractor={(group) => group.key}
        ListHeaderComponent={header}
        ListEmptyComponent={
          spines.isPending ? undefined : ctx.shelves.length === 0 ? (
            <View className="mx-4 items-center gap-3 border-b-[12px] border-plank bg-primary/40 px-5 py-12">
              <Text className="text-center font-display text-2xl uppercase text-contrast">Nenhuma prateleira ainda</Text>
              <Text className="text-center font-sans text-sm text-contrast/75">
                Crie prateleiras pelo site, ou desligue “Agrupar por prateleira” nos filtros para ver tudo junto.
              </Text>
            </View>
          ) : (
            empty
          )
        }
        contentContainerClassName="gap-6 pb-10"
        renderItem={({ item }) => (
          <View className="gap-1.5">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Abrir a prateleira ${item.name}`}
              onPress={() => openShelfTab(item.key)}
              className="flex-row items-baseline justify-between px-4"
            >
              <Text className="font-display text-[26px] uppercase" style={item.color ? { color: shelfTitleColor(item.color) } : undefined}>
                {item.name} ›
              </Text>
              <Text className="font-sans text-[13px] text-contrast/75">{plural(item.total, "item", "itens")}</Text>
            </Pressable>
            {item.books.length > 0 ? (
              <ShelfRow books={item.books} view={view} selection={selection} selectedId={openBookId} onOpen={onOpen} />
            ) : (
              <Text className="px-4 font-sans text-sm text-contrast/70">Prateleira vazia. Coloque livros pelo site ou pela seleção.</Text>
            )}
          </View>
        )}
      />
    );
  } else if (view === "covers") {
    content = (
      <CoverGrid
        books={coverBooks}
        selection={selection}
        onOpen={onOpen}
        loadingMore={covers.isFetchingNextPage}
        onEndReached={() => {
          if (covers.hasNextPage && !covers.isFetchingNextPage) void covers.fetchNextPage();
        }}
        header={
          <View>
            {header}
            {!covers.isPending && coverBooks.length === 0 ? empty : null}
          </View>
        }
      />
    );
  } else {
    content = (
      <SpineCase
        books={spines.data ?? []}
        selection={selection}
        selectedId={openBookId}
        onOpen={onOpen}
        header={
          <View>
            {header}
            {!spines.isPending && (spines.data ?? []).length === 0 ? empty : null}
          </View>
        }
      />
    );
  }

  return (
    <SafeAreaView edges={["top", "left", "right"]} className="flex-1 bg-page">
      {content}

      {selection.active && (
        <SelectionActions
          bookIds={[...selection.ids]}
          shelves={ctx.shelves}
          openShelfId={state.shelf?.id ?? null}
          onDone={(message) => {
            setNotice(message);
            selection.clear();
          }}
        />
      )}

      <BookSheet
        book={openBook}
        shelves={openBook ? ctx.shelves.filter((shelf) => openBook.shelves.some((link) => link.shelfId === shelf.id)) : undefined}
        onClose={() => setOpenBookId(null)}
      />

      <FilterSheet
        visible={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        status={choices.status}
        onStatus={(status) => update({ status })}
        view={mode === "series" ? null : choices.view}
        onView={(next) => update({ view: next })}
        sort={mode === "series" ? null : choices.sort}
        onSort={(sort) => update({ sort })}
        hideSeries={state.hasSeries && mode !== "series" ? choices.hideSeries : undefined}
        onHideSeries={(hideSeries) => update({ hideSeries })}
        grouped={state.isMain ? choices.grouped : undefined}
        onGrouped={(grouped) => update({ grouped })}
        resultLabel={`Ver ${total}`}
        onClear={clearFilters}
      />
    </SafeAreaView>
  );
}
