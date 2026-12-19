import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";

import palette from "@/theme/palette";

/*
 * Registrar a leitura à mão (aba Leitura): a página em que parou, com − e +,
 * quando o livro tem o número de páginas; sem ele, a porcentagem. O leitor
 * do app (etapa 3) vai salvar sozinho.
 */
export default function LogProgress({
  pageCount,
  currentPage,
  percentage,
  saving,
  onSave,
}: {
  pageCount: number | null;
  currentPage: number;
  percentage: number;
  saving: boolean;
  onSave: (entry: { mode: "page"; page: number; pageCount: number } | { mode: "percent"; percentage: number }) => void;
}) {
  const byPage = Boolean(pageCount);
  const [value, setValue] = useState(String(byPage ? currentPage : Math.round(percentage)));
  const max = byPage ? (pageCount ?? 0) : 100;
  const number = Math.min(Math.max(Number.parseInt(value, 10) || 0, 0), max);

  function step(delta: number) {
    setValue(String(Math.min(Math.max(number + delta, 0), max)));
  }

  function save() {
    if (byPage && pageCount) onSave({ mode: "page", page: number, pageCount });
    else onSave({ mode: "percent", percentage: number });
  }

  const square = "h-12 w-12 items-center justify-center border border-contrast/30";

  return (
    <View className="gap-2.5">
      <Text className="font-sans-medium text-[13px] text-contrast/80">{byPage ? `Parei na página (de ${pageCount})` : "Quanto já li (%)"}</Text>
      <View className="flex-row gap-2">
        <Pressable accessibilityRole="button" accessibilityLabel={byPage ? "Uma página a menos" : "Menos 1%"} onPress={() => step(-1)} className={square}>
          <Text className="font-sans text-2xl text-contrast">−</Text>
        </Pressable>
        <TextInput
          value={value}
          onChangeText={(text) => setValue(text.replace(/\D/g, ""))}
          keyboardType="number-pad"
          accessibilityLabel={byPage ? "Página em que parei" : "Porcentagem lida"}
          selectionColor={palette.interaction}
          className="h-12 flex-1 border border-contrast/20 bg-darkest text-center font-display text-[26px] text-contrast"
        />
        <Pressable accessibilityRole="button" accessibilityLabel={byPage ? "Uma página a mais" : "Mais 1%"} onPress={() => step(1)} className={square}>
          <Text className="font-sans text-2xl text-contrast">+</Text>
        </Pressable>
        <Pressable accessibilityRole="button" disabled={saving} onPress={save} className={`h-12 justify-center border-2 border-contrast/30 px-4 ${saving ? "opacity-50" : ""}`}>
          <Text className="font-display text-[19px] uppercase text-contrast">Salvar</Text>
        </Pressable>
      </View>
    </View>
  );
}
