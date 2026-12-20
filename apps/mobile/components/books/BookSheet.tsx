import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import { creatorsLabel } from "@rainbound/core/books/creators";
import { typeLabel } from "@rainbound/core/books/labels";
import type { SpineBook } from "@rainbound/core/books/spine";
import { formatVolumeNumber } from "@rainbound/core/series/rules";
import type { ReadingStatus } from "@rainbound/core/common/enums";

import BottomSheet from "@/components/common/BottomSheet";
import Button from "@/components/common/Button";
import { refreshBook, setStatus, useBookQuickView } from "@/lib/books/queries";
import { confirmFeedback } from "@/lib/haptics";
import { DURATION } from "@/lib/motion";
import { statusColors } from "@/lib/status";

import Cover from "./Cover";
import StatusPicker from "./StatusPicker";

/*
 * O livro tocado, numa gaveta (a janela rápida do site), usada pela estante,
 * pelos widgets e pelas seções. Com o livro da pessoa, também o status, as
 * prateleiras, "Ler" (com arquivo) e "Abrir livro"; com o de outra pessoa (`mine` falso), só as
 * informações. As prateleiras vêm de quem abre (`shelves`) ou, sem elas, da
 * API.
 */
export default function BookSheet({
  book,
  mine = true,
  shelves,
  onClose,
}: {
  book: SpineBook | null;
  mine?: boolean;
  shelves?: { id: number; name: string }[];
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  /* O último livro aberto: a gaveta continua com ele enquanto desce. */
  const [shown, setShown] = useState(book);
  /* O status escolhido aqui, enquanto a lista de quem abriu não recarrega. */
  const [status, setLocalStatus] = useState<ReadingStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (book && book !== shown) {
    setShown(book);
    setLocalStatus(null);
    setError(null);
  }

  const quickView = useBookQuickView(shown?.id ?? null, book !== null && mine && shelves === undefined);
  const bookShelves = shelves ?? quickView.data?.shelves ?? [];
  const currentStatus = status ?? shown?.status;

  const changeStatus = async (next: ReadingStatus) => {
    if (!shown || next === currentStatus) return;

    const before = currentStatus;

    setLocalStatus(next);
    setError(null);

    try {
      await setStatus(shown.id, next);
      confirmFeedback();
      await refreshBook(queryClient, shown.id);
    } catch {
      setLocalStatus(before ?? null);
      setError("Não deu para mudar o status. Tente de novo.");
    }
  };

  /* Fecha a gaveta e, depois que ela desce, abre a tela (trocar de tela com a gaveta aberta falha no iPhone). */
  const openScreen = (pathname: "/livro/[id]" | "/ler/[id]", id: number) => {
    onClose();
    setTimeout(() => router.push({ pathname, params: { id: String(id) } }), DURATION + 40);
  };

  return (
    <BottomSheet visible={book !== null} onClose={onClose} label={shown ? shown.title : "Livro"}>
      {shown && currentStatus && (
        <View className="gap-4 px-4 pb-1">
          <View className="flex-row gap-3.5">
            <Cover uri={shown.coverUrl} width={88} book={shown} />

            <View className="flex-1 gap-1.5">
              <Text accessibilityRole="header" numberOfLines={3} className="font-display text-[28px] uppercase leading-none text-contrast">
                {shown.title}
              </Text>
              <Text numberOfLines={2} className="font-sans text-sm text-contrast/75">
                {creatorsLabel(shown.creator)}
              </Text>
              {shown.seriesName ? (
                <Text numberOfLines={1} className="font-sans text-[13px] text-interaction">
                  {shown.seriesName}
                  {shown.volumeNumber != null ? ` · vol. ${formatVolumeNumber(shown.volumeNumber)}` : ""}
                </Text>
              ) : null}
              <View className="flex-row flex-wrap gap-1.5">
                <Text className="bg-contrast/10 px-2 py-1 font-sans text-xs text-contrast">{typeLabel[shown.type]}</Text>
                {shown.pageCount ? <Text className="bg-contrast/10 px-2 py-1 font-sans text-xs text-contrast">{shown.pageCount} páginas</Text> : null}
              </View>
            </View>
          </View>

          <View className="gap-2">
            <View className="flex-row items-baseline justify-between">
              <Text className="font-display text-[34px] text-contrast">{Math.round(shown.percentage)}%</Text>
              {shown.readPages ? (
                <Text className="font-sans text-[13px] text-contrast/75">
                  {shown.readPages.current} de {shown.readPages.total} páginas
                </Text>
              ) : null}
            </View>
            <View className="h-1.5 bg-darkest">
              <View className="h-full" style={{ width: `${Math.min(shown.percentage, 100)}%`, backgroundColor: statusColors[currentStatus] }} />
            </View>
          </View>

          {mine && (
            <>
              <StatusPicker status={currentStatus} onChange={(next) => void changeStatus(next)} />
              {error && <Text className="font-sans text-sm text-danger">{error}</Text>}

              {bookShelves.length > 0 && (
                <View className="flex-row flex-wrap items-center gap-1.5">
                  <Text className="mr-0.5 font-sans text-xs text-contrast/75">Nas prateleiras</Text>
                  {bookShelves.map((shelf) => (
                    <Text key={shelf.id} className="border border-contrast/30 px-2.5 py-1 font-sans-semibold text-xs text-contrast">
                      {shelf.name}
                    </Text>
                  ))}
                </View>
              )}

              {shown.hasFile && <Button label={shown.percentage > 0 && shown.percentage < 100 ? "Continuar lendo" : "Ler"} onPress={() => openScreen("/ler/[id]", shown.id)} />}
              <Button label="Abrir livro" variant={shown.hasFile ? "ghost" : "primary"} onPress={() => openScreen("/livro/[id]", shown.id)} />
            </>
          )}
        </View>
      )}
    </BottomSheet>
  );
}
