import { Pencil, Plus, Trash2 } from "lucide-react-native";
import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";

import type { Bookmark, ReaderProgress } from "@rainbound/core/reading/readerData";

import BottomSheet from "@/components/common/BottomSheet";
import { confirmFeedback } from "@/lib/haptics";
import palette from "@/theme/palette";

type Position = Pick<ReaderProgress, "currentPosition" | "percentage" | "locator">;

function positionLabel(position: Position) {
  return `Página ${position.currentPosition + 1} · ${Math.round(position.percentage)}%`;
}

function fail(message: string) {
  Alert.alert(message, "Verifique a conexão e tente de novo.");
}

/*
 * "Onde parei" (o progresso salvo, com "Salvar aqui" para gravar mesmo
 * voltando) e os marcadores com nome, como o painel do site: criar na
 * posição atual, ir, renomear e apagar.
 */
export default function BookmarksSheet({
  visible,
  onClose,
  current,
  saved,
  suggestedName,
  bookmarks,
  onGo,
  onSaveHere,
  onCreate,
  onRename,
  onDelete,
}: {
  visible: boolean;
  onClose: () => void;
  current: ReaderProgress | null;
  saved: ReaderProgress | null;
  suggestedName: string;
  bookmarks: Bookmark[];
  onGo: (locator: string) => void;
  onSaveHere: () => Promise<void>;
  onCreate: (name: string) => Promise<void>;
  onRename: (id: number, name: string) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<{ id: number; name: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const savedHere = Boolean(current && saved && current.locator === saved.locator);

  async function run(action: () => Promise<void>, error: string) {
    setBusy(true);

    try {
      await action();
      confirmFeedback();
    } catch {
      fail(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <BottomSheet visible={visible} onClose={onClose} label="Marcadores">
      <ScrollView style={{ maxHeight: 480 }} keyboardShouldPersistTaps="handled">
        <Text className="pb-2 font-sans text-xs uppercase tracking-[2px] text-contrast/50">Onde parei</Text>
        <View className="gap-3 border border-contrast/15 p-3">
          <Text className="font-sans text-base text-contrast">{saved ? positionLabel(saved) : "Nada salvo ainda"}</Text>
          <View className="flex-row flex-wrap gap-2">
            {saved && (
              <SheetButton label="Ir para onde parei" onPress={() => onGo(saved.locator)} />
            )}
            <SheetButton label={savedHere ? "Salvo nesta página" : "Salvar aqui"} disabled={!current || savedHere || busy} onPress={() => void run(onSaveHere, "Não foi possível salvar a posição.")} />
          </View>
        </View>

        <Text className="pb-2 pt-5 font-sans text-xs uppercase tracking-[2px] text-contrast/50">Marcadores</Text>
        <View className="flex-row gap-2 pb-3">
          <TextInput
            accessibilityLabel="Nome do marcador novo"
            value={name}
            onChangeText={setName}
            placeholder={suggestedName}
            placeholderTextColor={`${palette.contrast}59`}
            selectionColor={palette.interaction}
            returnKeyType="done"
            onSubmitEditing={() => current && void run(async () => { await onCreate(name.trim() || suggestedName); setName(""); }, "Não foi possível criar o marcador.")}
            className="h-11 flex-1 border border-contrast/20 bg-darkest px-3 font-sans text-base text-contrast"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Criar marcador aqui"
            disabled={!current || busy}
            onPress={() => void run(async () => { await onCreate(name.trim() || suggestedName); setName(""); }, "Não foi possível criar o marcador.")}
            className="h-11 w-11 items-center justify-center bg-danger active:opacity-80"
            style={{ opacity: !current || busy ? 0.5 : 1 }}
          >
            <Plus size={20} color={palette.primary} />
          </Pressable>
        </View>

        {bookmarks.map((bookmark) =>
          editing?.id === bookmark.id ? (
            <View key={bookmark.id} className="flex-row items-center gap-2 py-1.5">
              <TextInput
                accessibilityLabel="Nome do marcador"
                value={editing.name}
                onChangeText={(text) => setEditing({ id: bookmark.id, name: text })}
                autoFocus
                selectionColor={palette.interaction}
                returnKeyType="done"
                onSubmitEditing={() => editing.name.trim() && void run(async () => { await onRename(bookmark.id, editing.name); setEditing(null); }, "Não foi possível renomear o marcador.")}
                className="h-11 flex-1 border border-interaction bg-darkest px-3 font-sans text-base text-contrast"
              />
              <SheetButton label="Cancelar" onPress={() => setEditing(null)} />
            </View>
          ) : (
            <View key={bookmark.id} className="flex-row items-center border-b border-contrast/10">
              <Pressable accessibilityRole="button" onPress={() => onGo(bookmark.locator)} className="flex-1 gap-0.5 py-3 active:opacity-70">
                <Text numberOfLines={1} className="font-sans-medium text-base text-contrast">
                  {bookmark.name}
                </Text>
                <Text className="font-sans text-xs text-contrast/50">{positionLabel(bookmark)}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={`Editar nome de ${bookmark.name}`} onPress={() => setEditing({ id: bookmark.id, name: bookmark.name })} className="h-11 w-11 items-center justify-center active:opacity-60">
                <Pencil size={16} color={palette.contrast} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Apagar ${bookmark.name}`}
                onPress={() =>
                  Alert.alert("Apagar o marcador?", bookmark.name, [
                    { text: "Cancelar", style: "cancel" },
                    { text: "Apagar", style: "destructive", onPress: () => void run(() => onDelete(bookmark.id), "Não foi possível apagar o marcador.") },
                  ])
                }
                className="h-11 w-11 items-center justify-center active:opacity-60"
              >
                <Trash2 size={16} color={palette.danger} />
              </Pressable>
            </View>
          ),
        )}
      </ScrollView>
    </BottomSheet>
  );
}

function SheetButton({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} className="h-10 justify-center border border-contrast/25 px-3 active:bg-contrast/10" style={{ opacity: disabled ? 0.5 : 1 }}>
      <Text className="font-display text-lg uppercase text-contrast">{label}</Text>
    </Pressable>
  );
}
