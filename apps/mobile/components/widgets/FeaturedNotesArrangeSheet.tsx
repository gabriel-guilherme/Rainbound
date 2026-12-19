import { ArrowDown, ArrowUp } from "lucide-react-native";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import BottomSheet from "@/components/common/BottomSheet";
import { apiFetch } from "@/lib/api";
import { tapFeedback } from "@/lib/haptics";
import palette from "@/theme/palette";

type ArrangeNote = { id: number; text: string; location: string | null; book: { title: string } };

/*
 * "Arrumar" das anotações em destaque (o FeaturedNotesArrangeButton do
 * site, em gaveta): subir e descer uma casa de cada vez, gravando na hora
 * (POST /v1/notes/{id}/move). A ordem na gaveta muda logo; o widget
 * recarrega depois de cada passo.
 */
export default function FeaturedNotesArrangeSheet({
  visible,
  notes,
  onClose,
  onMoved,
}: {
  visible: boolean;
  notes: ArrangeNote[];
  onClose: () => void;
  onMoved: () => void;
}) {
  const [order, setOrder] = useState<number[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const ids = order ?? notes.map((note) => note.id);
  const byId = new Map(notes.map((note) => [note.id, note]));
  const shown = ids.map((id) => byId.get(id)).filter((note): note is ArrangeNote => Boolean(note));

  const move = async (index: number, step: -1 | 1) => {
    const note = shown[index];
    const next = [...ids];

    [next[index], next[index + step]] = [next[index + step], next[index]];
    tapFeedback();
    setOrder(next);
    setError(null);

    try {
      await apiFetch(`/v1/notes/${note.id}/move`, { method: "POST", json: { step } });
      onMoved();
    } catch {
      setOrder(ids);
      setError("Não deu para mudar a ordem. Tente de novo.");
    }
  };

  const close = () => {
    onClose();
    setOrder(null);
    setError(null);
  };

  return (
    <BottomSheet visible={visible} onClose={close} label="Arrumar anotações em destaque">
      <View className="gap-1 px-4 pb-3">
        <Text className="font-display text-2xl uppercase text-contrast">Arrumar destaques</Text>
        <Text className="font-sans text-xs text-contrast/70">A ordem vale no Início e no seu perfil.</Text>
      </View>

      <ScrollView contentContainerClassName="gap-2 px-4 pb-2">
        {shown.map((note, index) => (
          <View key={note.id} className="flex-row items-center gap-1 bg-darkest py-1 pl-3 pr-1">
            <View className="min-w-0 flex-1 py-1.5">
              <Text numberOfLines={2} className="font-reading-italic text-sm text-contrast">
                “{note.text}”
              </Text>
              <Text numberOfLines={1} className="font-sans text-xs text-contrast/60">
                {note.book.title}
                {note.location ? ` · ${note.location}` : ""}
              </Text>
            </View>
            <ArrowButton label="Subir" disabled={index === 0} onPress={() => void move(index, -1)} up />
            <ArrowButton label="Descer" disabled={index === shown.length - 1} onPress={() => void move(index, 1)} />
          </View>
        ))}
        {error && <Text className="font-sans text-sm text-danger">{error}</Text>}
      </ScrollView>
    </BottomSheet>
  );
}

function ArrowButton({ label, disabled, onPress, up = false }: { label: string; disabled: boolean; onPress: () => void; up?: boolean }) {
  const Icon = up ? ArrowUp : ArrowDown;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className="h-11 w-11 items-center justify-center"
      style={{ opacity: disabled ? 0.3 : 1 }}
    >
      <Icon size={16} color={palette.contrast} />
    </Pressable>
  );
}
