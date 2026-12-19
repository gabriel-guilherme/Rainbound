import { useState } from "react";
import { Alert, Pressable, Text, TextInput, View } from "react-native";

import palette from "@/theme/palette";

type Note = { id: number; text: string; location: string | null; createdAt: string | Date };

const dateFormat = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" });

/*
 * Aba Notas: escrever uma anotação (com a página ou o capítulo, se quiser)
 * e as que já existem, da mais nova para a mais antiga, no texto corrido
 * do site (EB Garamond). Apagar pergunta antes.
 */
export default function BookNotes({
  notes,
  saving,
  onAdd,
  onDelete,
}: {
  notes: Note[];
  saving: boolean;
  onAdd: (text: string, location: string | null) => Promise<void>;
  onDelete: (id: number) => void;
}) {
  const [text, setText] = useState("");
  const [location, setLocation] = useState("");

  async function submit() {
    if (!text.trim()) return;

    await onAdd(text.trim(), location.trim() || null);
    setText("");
    setLocation("");
  }

  function confirmDelete(note: Note) {
    Alert.alert("Apagar a anotação?", "Não dá para desfazer.", [
      { text: "Cancelar", style: "cancel" },
      { text: "Apagar", style: "destructive", onPress: () => onDelete(note.id) },
    ]);
  }

  return (
    <View className="gap-4">
      <View className="gap-2">
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Escreva uma anotação"
          placeholderTextColor={`${palette.contrast}80`}
          accessibilityLabel="Anotação"
          multiline
          textAlignVertical="top"
          className="min-h-[96px] border border-contrast/20 bg-darkest p-3 font-reading text-[17px] text-contrast"
        />
        <View className="flex-row gap-2">
          <TextInput
            value={location}
            onChangeText={setLocation}
            placeholder="Página ou capítulo (opcional)"
            placeholderTextColor={`${palette.contrast}80`}
            accessibilityLabel="Página ou capítulo"
            className="h-11 flex-1 border border-contrast/20 bg-darkest px-3 font-sans text-sm text-contrast"
          />
          <Pressable accessibilityRole="button" disabled={saving || !text.trim()} onPress={() => void submit()} className={`h-11 justify-center bg-danger px-4 ${saving || !text.trim() ? "opacity-50" : ""}`}>
            <Text className="font-display text-lg uppercase text-primary">Salvar</Text>
          </Pressable>
        </View>
      </View>

      {notes.length === 0 ? (
        <Text className="font-sans text-sm text-contrast/70">Nenhuma anotação ainda.</Text>
      ) : (
        notes.map((note) => (
          <View key={note.id} className="gap-2 bg-primary p-3.5">
            <Text className="font-reading text-[17px] leading-6 text-contrast">{note.text}</Text>
            <View className="flex-row items-center justify-between">
              <Text className="font-sans text-xs text-contrast/70">
                {note.location ? `${note.location} · ` : ""}
                {dateFormat.format(new Date(note.createdAt))}
              </Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Apagar a anotação" onPress={() => confirmDelete(note)} hitSlop={10}>
                <Text className="font-sans text-xs text-danger">Apagar</Text>
              </Pressable>
            </View>
          </View>
        ))
      )}
    </View>
  );
}
