import { useQueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { useState } from "react";
import { Alert, Linking, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { formatCreators } from "@rainbound/core/books/creators";
import { readUrlLabel } from "@rainbound/core/books/readUrl";
import { getSpineLookForBook, toSpineBook } from "@rainbound/core/books/spine";
import { formatVolumeNumber } from "@rainbound/core/series/rules";
import type { ReadingStatus } from "@rainbound/core/common/enums";

import BookDetails from "@/components/books/BookDetails";
import BookNotes from "@/components/books/BookNotes";
import LogProgress from "@/components/books/LogProgress";
import StatusPicker from "@/components/books/StatusPicker";
import LoadingScreen from "@/components/common/LoadingScreen";
import Button from "@/components/common/Button";
import { addNote, deleteNote, logProgress, refreshBook, setPrivacy, setStatus, useBookPage } from "@/lib/books/queries";
import { resolveColor } from "@/lib/colors";
import { confirmFeedback } from "@/lib/haptics";
import { statusColors } from "@/lib/status";
import palette from "@/theme/palette";

const TABS = [
  { id: "reading", label: "Leitura" },
  { id: "details", label: "Detalhes" },
  { id: "notes", label: "Notas" },
] as const;

type TabId = (typeof TABS)[number]["id"];

/*
 * Página do livro em tela cheia, com os dados da mesma rota do site: "Ler"
 * abre o leitor (livro com arquivo); sem arquivo, a leitura se registra à mão.
 */
export default function BookScreen() {
  const { id: rawId } = useLocalSearchParams<{ id: string }>();
  const id = Number(rawId);
  const queryClient = useQueryClient();
  const page = useBookPage(id);
  const [tab, setTab] = useState<TabId>("reading");
  const [busy, setBusy] = useState(false);

  async function act(action: () => Promise<unknown>, feedback = true) {
    setBusy(true);

    try {
      await action();
      if (feedback) confirmFeedback();
      await refreshBook(queryClient, id);
    } catch (error) {
      Alert.alert("Não deu certo", error instanceof Error ? error.message : "Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  if (page.isError) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center gap-4 bg-page px-6">
        <Text className="text-center font-display text-2xl uppercase text-contrast">Livro não encontrado</Text>
        <Button label="Voltar" variant="ghost" onPress={() => router.back()} />
      </SafeAreaView>
    );
  }

  if (!page.data) return <LoadingScreen />;

  const { book, shelves, bookShelfIds } = page.data;
  const spine = toSpineBook(book);
  const look = getSpineLookForBook(spine);
  const shelfNames = shelves.filter((shelf) => bookShelfIds.includes(shelf.id)).map((shelf) => shelf.name);

  return (
    <SafeAreaView edges={["top", "left", "right"]} className="flex-1 bg-page">
      <View className="flex-row items-center px-2">
        <Pressable accessibilityRole="button" onPress={() => router.back()} className="h-11 flex-row items-center gap-0.5 px-2">
          <ChevronLeft size={22} color={palette.contrast} />
          <Text className="font-sans text-[15px] text-contrast">Estante</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerClassName="gap-4 px-4 pb-12 pt-2" keyboardShouldPersistTaps="handled">
        <View className="flex-row items-end gap-4">
          <View style={{ width: 112, aspectRatio: 7 / 10, backgroundColor: resolveColor(look.background) }} className="justify-end p-2.5">
            {book.coverUrl ? (
              <Image source={{ uri: book.coverUrl }} contentFit="cover" style={{ position: "absolute", inset: 0 }} accessibilityIgnoresInvertColors />
            ) : (
              <Text numberOfLines={4} className="font-display text-lg uppercase" style={{ color: resolveColor(look.foreground) }}>
                {book.title}
              </Text>
            )}
          </View>
          <View className="flex-1 gap-1.5">
            <Text accessibilityRole="header" className="font-display text-[34px] uppercase leading-none text-contrast">
              {book.title}
            </Text>
            {book.creator ? <Text className="font-sans text-[15px] text-contrast/80">{formatCreators(book.creator)}</Text> : null}
            {book.series ? (
              <Text className="font-sans text-[13px] text-interaction">
                {book.series.name}
                {book.volumeNumber != null ? ` · vol. ${formatVolumeNumber(book.volumeNumber)}` : ""}
              </Text>
            ) : null}
          </View>
        </View>

        <StatusPicker status={book.status} disabled={busy} onChange={(status: ReadingStatus) => void act(() => setStatus(id, status))} />

        <View className="gap-2.5 border-b-[10px] border-darkest bg-primary p-3.5">
          <View className="flex-row items-baseline justify-between">
            <Text className="font-display text-[44px] text-contrast">{Math.round(spine.percentage)}%</Text>
            {spine.readPages ? (
              <Text className="font-sans text-[13px] text-contrast/75">
                {spine.readPages.current} de {spine.readPages.total} páginas
              </Text>
            ) : null}
          </View>
          <View className="h-1.5 bg-darkest">
            <View className="h-full" style={{ width: `${Math.min(spine.percentage, 100)}%`, backgroundColor: statusColors[book.status] }} />
          </View>
          {spine.hasFile ? <Button label={spine.percentage > 0 && spine.percentage < 100 ? "Continuar lendo" : "Ler"} onPress={() => router.push({ pathname: "/ler/[id]", params: { id: String(book.id) } })} /> : null}
          {book.readUrl ? <Button label={readUrlLabel(book.readUrl)} onPress={() => void Linking.openURL(book.readUrl ?? "")} /> : null}
        </View>

        <View accessibilityRole="tablist" className="-mx-2 flex-row border-b border-contrast/10">
          {TABS.map((item) => {
            const active = tab === item.id;

            return (
              <Pressable key={item.id} accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={() => setTab(item.id)} className="min-h-[44px] flex-row items-baseline gap-1.5 px-2 pb-2.5 pt-2.5">
                <Text className={`font-display text-xl uppercase ${active ? "text-contrast" : "text-contrast/70"}`}>{item.label}</Text>
                {item.id === "notes" && book.notes.length > 0 ? <Text className="font-sans text-xs text-contrast/70">{book.notes.length}</Text> : null}
                {active && <View className="absolute bottom-0 left-2 right-2 h-[3px] bg-danger" />}
              </Pressable>
            );
          })}
        </View>

        {tab === "reading" && (
          <LogProgress
            key={`${book.progress?.currentPosition ?? 0}-${book.pageCount ?? 0}`}
            pageCount={book.pageCount}
            currentPage={spine.readPages?.current ?? 0}
            percentage={spine.percentage}
            saving={busy}
            onSave={(entry) => void act(() => logProgress(id, entry))}
          />
        )}

        {tab === "details" && (
          <BookDetails book={book} shelfNames={shelfNames} onPrivacy={(isPrivate) => void act(() => setPrivacy(id, isPrivate))} />
        )}

        {tab === "notes" && (
          <BookNotes
            notes={book.notes}
            saving={busy}
            onAdd={(text, location) => act(() => addNote(id, text, location))}
            onDelete={(noteId) => void act(() => deleteNote(noteId), false)}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
