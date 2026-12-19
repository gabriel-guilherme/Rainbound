import { Pressable, Text, View } from "react-native";

/*
 * A barra da seleção em massa, no lugar da busca (clara, para ficar claro
 * que é outro modo): quantos estão marcados, marcar todos e "Concluir".
 */
export default function SelectionBar({
  count,
  allMarked,
  onToggleAll,
  onDone,
}: {
  count: number;
  allMarked: boolean;
  onToggleAll: () => void;
  onDone: () => void;
}) {
  return (
    <View className="mx-4 h-[52px] flex-row items-center gap-1.5 bg-contrast pl-3 pr-1.5">
      <Text accessibilityLiveRegion="polite" className="flex-1 font-display text-[22px] uppercase text-primary">
        {count === 0 ? "Nada marcado" : `${count} ${count === 1 ? "livro" : "livros"}`}
      </Text>
      <Pressable onPress={onToggleAll} className="h-11 justify-center px-2">
        <Text className="font-sans text-sm text-primary underline">{allMarked ? "Nenhum" : "Todos"}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={onDone} className="h-10 justify-center bg-primary px-3.5">
        <Text className="font-display text-lg uppercase text-contrast">Concluir</Text>
      </Pressable>
    </View>
  );
}
