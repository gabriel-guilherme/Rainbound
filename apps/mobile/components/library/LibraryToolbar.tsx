import { SlidersHorizontal, Search, X } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";

import { statusLabel } from "@rainbound/core/books/labels";
import type { ReadingStatus } from "@rainbound/db/enums";

import { statusColors } from "@/lib/status";
import palette from "@/theme/palette";

const SEARCH_DELAY_MS = 300;

/*
 * Busca e "Filtros" da estante, como no site no celular: a busca vale
 * depois de uma pausa na digitação; "Filtros" abre a gaveta e mostra
 * quantos estão ligados; embaixo, os ligados com o × que os tira.
 */
export default function LibraryToolbar({
  q,
  status,
  hideSeries,
  onSearch,
  onOpenFilters,
  onClearStatus,
  onClearHideSeries,
}: {
  q: string;
  status: ReadingStatus | null;
  hideSeries: boolean;
  onSearch: (value: string) => void;
  onOpenFilters: () => void;
  onClearStatus: () => void;
  onClearHideSeries: () => void;
}) {
  const [text, setText] = useState(q);
  const active = (status ? 1 : 0) + (hideSeries ? 1 : 0);

  useEffect(() => {
    if (text === q) return;

    const timer = setTimeout(() => onSearch(text), SEARCH_DELAY_MS);

    return () => clearTimeout(timer);
  }, [text, q, onSearch]);

  return (
    <View className="gap-2 px-4">
      <View className="flex-row gap-2">
        <View className="h-11 flex-1 flex-row items-center gap-2 border border-contrast/20 bg-darkest px-3">
          <Search size={18} color={`${palette.contrast}b3`} />
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Buscar título ou autor"
            placeholderTextColor={`${palette.contrast}80`}
            accessibilityLabel="Buscar título ou autor"
            returnKeyType="search"
            autoCorrect={false}
            className="flex-1 font-sans text-[15px] text-contrast"
          />
          {text ? (
            <Pressable accessibilityLabel="Limpar a busca" onPress={() => setText("")} hitSlop={10}>
              <X size={16} color={palette.contrast} />
            </Pressable>
          ) : null}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={active ? `Filtros, ${active} ligados` : "Filtros"}
          onPress={onOpenFilters}
          className="h-11 flex-row items-center gap-2 border border-contrast/30 px-3"
        >
          <SlidersHorizontal size={17} color={palette.contrast} />
          <Text className="font-sans text-sm text-contrast">Filtros</Text>
          {active > 0 && (
            <View className="h-[18px] min-w-[18px] items-center justify-center bg-danger px-1">
              <Text className="font-sans-bold text-[11px] text-primary">{active}</Text>
            </View>
          )}
        </Pressable>
      </View>

      {active > 0 && (
        <View className="flex-row flex-wrap gap-1.5">
          {status && (
            <Pressable accessibilityLabel={`Tirar o filtro ${statusLabel[status]}`} onPress={onClearStatus} className="h-8 flex-row items-center gap-2 bg-contrast/15 px-2.5">
              <View className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: statusColors[status] }} />
              <Text className="font-sans text-[13px] text-contrast">{statusLabel[status]}</Text>
              <X size={13} color={palette.contrast} />
            </Pressable>
          )}
          {hideSeries && (
            <Pressable accessibilityLabel="Tirar o filtro Sem séries" onPress={onClearHideSeries} className="h-8 flex-row items-center gap-2 bg-contrast/15 px-2.5">
              <Text className="font-sans text-[13px] text-contrast">Sem séries</Text>
              <X size={13} color={palette.contrast} />
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}
