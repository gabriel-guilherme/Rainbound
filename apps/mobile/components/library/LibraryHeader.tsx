import { Plus } from "lucide-react-native";
import { Linking, Pressable, Text, View } from "react-native";

import { formatStorageSize } from "@rainbound/core/books/files";

import { SITE_URL } from "@/lib/config";
import palette from "@/theme/palette";

/* Cadastro de livros ainda é pelo site (o app ganha o envio de arquivos numa próxima etapa). */
const SITE_NEW_BOOK_URL = `${SITE_URL}/library/new`;

/* Cabeçalho da estante: título, quantos itens, o espaço usado e "Adicionar". */
export default function LibraryHeader({ count, storage }: { count: string; storage?: { used: number; limit: number } }) {
  return (
    <View className="flex-row items-center justify-between gap-3 px-4">
      <View className="flex-1 gap-1">
        <Text accessibilityRole="header" className="font-display text-[34px] uppercase leading-none text-contrast">
          Minha estante
        </Text>
        <Text className="font-sans text-[13px] text-contrast/75">
          {count}
          {storage ? ` · ${formatStorageSize(storage.used)} de ${formatStorageSize(storage.limit)}` : ""}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Adicionar livro (abre o site)"
        onPress={() => void Linking.openURL(SITE_NEW_BOOK_URL).catch(() => {})}
        className="h-11 w-11 items-center justify-center bg-danger"
      >
        <Plus size={22} color={palette.primary} strokeWidth={2.4} />
      </Pressable>
    </View>
  );
}
