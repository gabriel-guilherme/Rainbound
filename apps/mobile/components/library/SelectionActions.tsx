import { useQueryClient } from "@tanstack/react-query";
import { Library, Lock, Rows3, Trash2 } from "lucide-react-native";
import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { statusLabel, statusOptions } from "@rainbound/core/books/labels";

import BottomSheet from "@/components/common/BottomSheet";
import { confirmFeedback } from "@/lib/haptics";
import { deleteBooks, setBooksPrivacy, setBooksShelf, setBooksStatus } from "@/lib/library/actions";
import { invalidateLibrary } from "@/lib/library/queries";
import type { LibraryShelf } from "@/lib/library/types";
import { statusColors } from "@/lib/status";
import palette from "@/theme/palette";

type Sheet = "status" | "shelf" | "privacy" | null;

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

function SheetOption({ label, onPress, color }: { label: string; onPress: () => void; color?: string }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="h-[52px] flex-row items-center gap-3 border-b border-contrast/10 px-4 active:bg-contrast/5">
      {color && <View className="h-3 w-3 rounded-full" style={{ backgroundColor: color }} />}
      <Text className="font-sans-medium text-base text-contrast">{label}</Text>
    </Pressable>
  );
}

/*
 * As ações da seleção em massa, em botões grandes no pé da tela (no lugar
 * das abas): status, prateleira (colocar numa sua ou tirar da aberta),
 * privacidade e apagar (sempre perguntando antes). As mesmas rotas do
 * site (/v1/library/bulk/...). Depois de uma ação, a estante recarrega e
 * a seleção limpa.
 */
export default function SelectionActions({
  bookIds,
  shelves,
  openShelfId,
  onDone,
}: {
  bookIds: number[];
  shelves: LibraryShelf[];
  openShelfId: number | null;
  onDone: (message: string) => void;
}) {
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const [sheet, setSheet] = useState<Sheet>(null);
  const [busy, setBusy] = useState(false);
  const disabled = bookIds.length === 0 || busy;

  async function run(action: () => Promise<{ count: number }>, message: (count: number) => string) {
    setSheet(null);
    setBusy(true);

    try {
      const { count } = await action();

      confirmFeedback();
      await invalidateLibrary(queryClient);
      onDone(message(count));
    } catch (error) {
      Alert.alert("Não deu certo", error instanceof Error ? error.message : "Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  function confirmDelete() {
    Alert.alert(
      `Apagar ${plural(bookIds.length, "livro", "livros")}?`,
      "Os livros saem da estante com os arquivos, as capas, as notas e o progresso. Não dá para desfazer.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Apagar",
          style: "destructive",
          onPress: () => void run(() => deleteBooks(bookIds), (count) => `${plural(count, "livro apagado", "livros apagados")}.`),
        },
      ],
    );
  }

  const buttons = [
    { key: "status", label: "Status", icon: Library, onPress: () => setSheet("status") },
    { key: "shelf", label: "Prateleira", icon: Rows3, onPress: () => setSheet("shelf") },
    { key: "privacy", label: "Privacidade", icon: Lock, onPress: () => setSheet("privacy") },
  ] as const;

  return (
    <>
      <View style={{ paddingBottom: insets.bottom + 8 }} className="flex-row gap-1.5 border-t border-contrast/10 bg-darkest px-3 pt-2.5">
        {buttons.map(({ key, label, icon: Icon, onPress }) => (
          <Pressable key={key} accessibilityRole="button" disabled={disabled} onPress={onPress} className={`h-[60px] flex-1 items-center justify-center gap-1 bg-contrast/10 ${disabled ? "opacity-40" : ""}`}>
            <Icon size={20} color={palette.contrast} />
            <Text className="font-sans-semibold text-xs text-contrast">{label}</Text>
          </Pressable>
        ))}
        <Pressable accessibilityRole="button" disabled={disabled} onPress={confirmDelete} className={`h-[60px] flex-1 items-center justify-center gap-1 bg-danger/20 ${disabled ? "opacity-40" : ""}`}>
          <Trash2 size={20} color={palette.danger} />
          <Text className="font-sans-semibold text-xs text-danger">Apagar</Text>
        </Pressable>
      </View>

      <BottomSheet visible={sheet === "status"} onClose={() => setSheet(null)} label="Mudar o status">
        {statusOptions.map((status) => (
          <SheetOption
            key={status}
            label={statusLabel[status]}
            color={statusColors[status]}
            onPress={() => void run(() => setBooksStatus(bookIds, status), (count) => `${plural(count, "livro", "livros")} em “${statusLabel[status]}”.`)}
          />
        ))}
      </BottomSheet>

      <BottomSheet visible={sheet === "shelf"} onClose={() => setSheet(null)} label="Prateleira">
        <ScrollView>
          {openShelfId !== null && (
            <SheetOption
              label="Tirar desta prateleira"
              onPress={() => void run(() => setBooksShelf(bookIds, openShelfId, "remove"), (count) => `${plural(count, "livro tirado", "livros tirados")} da prateleira.`)}
            />
          )}
          {shelves
            .filter((shelf) => shelf.id !== openShelfId)
            .map((shelf) => (
              <SheetOption
                key={shelf.id}
                label={`Colocar em ${shelf.name}`}
                onPress={() => void run(() => setBooksShelf(bookIds, shelf.id, "add"), (count) => `${plural(count, "livro colocado", "livros colocados")} em ${shelf.name}.`)}
              />
            ))}
          {shelves.length === 0 && <Text className="px-4 py-6 font-sans text-sm text-contrast/75">Você ainda não tem prateleiras. Crie a primeira no site.</Text>}
        </ScrollView>
      </BottomSheet>

      <BottomSheet visible={sheet === "privacy"} onClose={() => setSheet(null)} label="Privacidade">
        <SheetOption label="Tornar privados" onPress={() => void run(() => setBooksPrivacy(bookIds, true), (count) => `${plural(count, "livro privado", "livros privados")}.`)} />
        <SheetOption label="Tornar públicos" onPress={() => void run(() => setBooksPrivacy(bookIds, false), (count) => `${plural(count, "livro público", "livros públicos")}.`)} />
      </BottomSheet>
    </>
  );
}
