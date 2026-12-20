import { useState } from "react";
import { FlatList, Pressable, Text, TextInput, View } from "react-native";

import type { Chapter, PageInfo } from "@rainbound/core/reading/readerRules";

import BottomSheet from "@/components/common/BottomSheet";
import palette from "@/theme/palette";

const ROW_HEIGHT = 48;

/*
 * "Ir para a página" (PDF e CBZ: campo e a lista de páginas) ou o sumário
 * (EPUB, com os subitens recuados), como o painel do site. A atual vem
 * marcada e a lista já abre nela.
 */
export default function NavigatorSheet({
  visible,
  onClose,
  isPaged,
  chapters,
  pageInfo,
  onGoToPage,
  onGoToChapter,
}: {
  visible: boolean;
  onClose: () => void;
  isPaged: boolean;
  chapters: Chapter[];
  pageInfo: PageInfo;
  onGoToPage: (page: number) => void;
  onGoToChapter: (href: string) => void;
}) {
  const [typed, setTyped] = useState("");
  const { currentPage, totalPages } = pageInfo;

  function submit() {
    const page = Number(typed);

    setTyped("");
    if (Number.isInteger(page) && page >= 1 && page <= totalPages) onGoToPage(page);
  }

  if (isPaged) {
    const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

    return (
      <BottomSheet visible={visible} onClose={onClose} label="Ir para a página">
        <View className="flex-row items-center gap-3 pb-3">
          <Text className="font-sans text-xs uppercase tracking-[2px] text-contrast/50">Ir para</Text>
          <TextInput
            accessibilityLabel="Número da página"
            value={typed}
            onChangeText={setTyped}
            onSubmitEditing={submit}
            keyboardType="number-pad"
            returnKeyType="go"
            placeholder={String(currentPage)}
            placeholderTextColor={`${palette.contrast}59`}
            selectionColor={palette.interaction}
            className="h-11 w-24 border border-contrast/20 bg-darkest px-3 font-sans text-base text-contrast"
          />
          <Text className="font-sans text-sm text-contrast/40">de {totalPages}</Text>
        </View>
        <FlatList
          data={pages}
          keyExtractor={String}
          style={{ maxHeight: 360 }}
          initialScrollIndex={Math.max(0, Math.min(currentPage - 3, totalPages - 1))}
          getItemLayout={(_, index) => ({ length: ROW_HEIGHT, offset: ROW_HEIGHT * index, index })}
          renderItem={({ item: page }) => {
            const current = page === currentPage;

            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: current }}
                onPress={() => onGoToPage(page)}
                className={`flex-row items-center justify-between px-3 ${current ? "bg-contrast" : "active:bg-contrast/10"}`}
                style={{ height: ROW_HEIGHT }}
              >
                <Text className={`font-sans text-base ${current ? "text-primary" : "text-contrast"}`}>Página {page}</Text>
                {current && <Text className="font-sans text-xs uppercase tracking-[2px] text-primary/60">atual</Text>}
              </Pressable>
            );
          }}
        />
      </BottomSheet>
    );
  }

  const currentIndex = chapters.findIndex((chapter) => (pageInfo.chapterHref ? chapter.href === pageInfo.chapterHref : chapter.title === pageInfo.chapterTitle));

  return (
    <BottomSheet visible={visible} onClose={onClose} label="Sumário">
      <Text className="pb-2 font-sans text-xs uppercase tracking-[2px] text-contrast/50">Sumário</Text>
      <FlatList
        data={chapters}
        keyExtractor={(chapter, index) => `${index}-${chapter.href}`}
        style={{ maxHeight: 420 }}
        initialScrollIndex={currentIndex > 2 ? currentIndex - 2 : 0}
        getItemLayout={(_, index) => ({ length: ROW_HEIGHT, offset: ROW_HEIGHT * index, index })}
        renderItem={({ item: chapter, index }) => {
          const current = index === currentIndex;

          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: current }}
              onPress={() => onGoToChapter(chapter.href)}
              className={`justify-center pr-3 ${current ? "bg-contrast" : "active:bg-contrast/10"}`}
              style={{ height: ROW_HEIGHT, paddingLeft: 12 + chapter.level * 16 }}
            >
              <Text numberOfLines={1} className={`font-sans text-base ${current ? "text-primary" : chapter.level > 0 ? "text-contrast/75" : "text-contrast"}`}>
                {chapter.title}
              </Text>
            </Pressable>
          );
        }}
      />
    </BottomSheet>
  );
}
