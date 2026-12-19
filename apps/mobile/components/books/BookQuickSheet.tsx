import { useState } from "react";
import { Text, View } from "react-native";

import { statusLabel, typeLabel } from "@rainbound/core/books/labels";
import type { SpineBook } from "@rainbound/core/books/spine";
import { formatVolumeNumber } from "@rainbound/core/series/rules";

import BottomSheet from "@/components/common/BottomSheet";
import { statusColors } from "@/lib/status";
import { clampProgress, creatorsLabel, progressLabel } from "@/lib/widgets/bookItem";

import Cover from "./Cover";

/*
 * O resumo de um livro tocado num widget (a janela rápida do site, em
 * gaveta): capa, título, autor, tipo, status e progresso. Os atalhos
 * (abrir o livro, ler) chegam com a página do livro e o leitor do app.
 */
export default function BookQuickSheet({ book, onClose }: { book: SpineBook | null; onClose: () => void }) {
  /* O último livro aberto: a gaveta continua com ele enquanto desce. */
  const [shown, setShown] = useState(book);

  if (book && book !== shown) setShown(book);

  return (
    <BottomSheet visible={book !== null} onClose={onClose} label={shown ? `Livro ${shown.title}` : "Livro"}>
      {shown && (
        <View className="flex-row gap-4 px-4 pb-3">
          <Cover uri={shown.coverUrl} width={96} />

          <View className="min-w-0 flex-1 gap-1.5">
            <Text numberOfLines={3} className="font-display text-[26px] uppercase leading-[26px] text-contrast">
              {shown.title}
            </Text>
            <Text numberOfLines={2} className="font-sans text-sm text-contrast/70">
              {creatorsLabel(shown.creator)}
            </Text>
            {shown.seriesName && (
              <Text numberOfLines={1} className="font-sans text-sm text-contrast/70">
                {shown.seriesName}
                {shown.volumeNumber != null ? `, vol. ${formatVolumeNumber(shown.volumeNumber)}` : ""}
              </Text>
            )}

            <View className="mt-1 flex-row flex-wrap items-center gap-2">
              <View className="px-2 py-0.5" style={{ backgroundColor: statusColors[shown.status] }}>
                <Text className="font-sans-semibold text-xs text-on-status">{statusLabel[shown.status]}</Text>
              </View>
              <Text className="font-sans text-xs text-contrast/70">{typeLabel[shown.type]}</Text>
            </View>

            {(shown.status === "READING" || shown.percentage > 0) && (
              <View className="mt-1.5 gap-1">
                <View className="h-1 bg-contrast/10">
                  <View className="h-full bg-interaction" style={{ width: `${clampProgress(shown)}%` }} />
                </View>
                <Text className="font-sans text-xs text-contrast/70">{progressLabel(shown, "lido")}</Text>
              </View>
            )}
          </View>
        </View>
      )}
    </BottomSheet>
  );
}
