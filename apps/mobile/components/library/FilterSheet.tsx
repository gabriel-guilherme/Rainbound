import { Pressable, ScrollView, Text, View } from "react-native";

import { statusLabel, statusOptions } from "@rainbound/core/books/labels";
import { sortOptions, type LibraryView, type SortOption } from "@rainbound/core/books/library";
import type { ReadingStatus } from "@rainbound/db/enums";

import BottomSheet from "@/components/common/BottomSheet";
import Button from "@/components/common/Button";
import { statusColors } from "@/lib/status";
import palette from "@/theme/palette";

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="gap-2">
      <Text className="font-sans text-[11px] uppercase tracking-widest text-contrast/70">{title}</Text>
      <View className="flex-row flex-wrap gap-1.5">{children}</View>
    </View>
  );
}

function Tile({ label, active, onPress, stripe, role = "button" }: { label: string; active: boolean; onPress: () => void; stripe?: string; role?: "button" | "radio" }) {
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={role === "radio" ? { checked: active } : { selected: active }}
      onPress={onPress}
      className={`h-12 basis-[48%] flex-grow justify-center overflow-hidden pl-5 pr-3 ${active ? "bg-contrast" : "bg-contrast/5"}`}
    >
      {stripe && <View className="absolute bottom-0 left-0 top-0 w-1.5" style={{ backgroundColor: stripe }} />}
      <Text className={`font-sans-semibold text-[15px] ${active ? "text-primary" : "text-contrast"}`}>{label}</Text>
    </Pressable>
  );
}

function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (next: boolean) => void }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked }}
      onPress={() => onChange(!checked)}
      className={`h-14 basis-[48%] flex-grow justify-center gap-0.5 px-3 ${checked ? "border-2 border-interaction bg-interaction/25" : "bg-contrast/5"}`}
    >
      <Text className="font-sans-semibold text-sm text-contrast">{label}</Text>
      <Text className={`font-sans text-xs ${checked ? "text-status-read" : "text-contrast/70"}`}>{checked ? "Ligado" : "Desligado"}</Text>
    </Pressable>
  );
}

/*
 * Gaveta de filtros (a mesma do site no celular): status, exibição e
 * ordem. Cada escolha vale na hora e a estante atrás já muda; o botão do
 * pé diz quantos ficaram e fecha. O que a aba não tem não aparece.
 */
export default function FilterSheet({
  visible,
  onClose,
  status,
  onStatus,
  view,
  onView,
  sort,
  onSort,
  hideSeries,
  onHideSeries,
  grouped,
  onGrouped,
  resultLabel,
  onClear,
}: {
  visible: boolean;
  onClose: () => void;
  status: ReadingStatus | null;
  onStatus: (next: ReadingStatus | null) => void;
  /* null: a aba não tem lombadas/capas nem ordem (séries). */
  view: LibraryView | null;
  onView: (next: LibraryView) => void;
  sort: SortOption | null;
  onSort: (next: SortOption) => void;
  /* undefined: a aba não tem "Sem séries". */
  hideSeries: boolean | undefined;
  onHideSeries: (next: boolean) => void;
  /* undefined: só em Todas. */
  grouped: boolean | undefined;
  onGrouped: (next: boolean) => void;
  resultLabel: string;
  onClear: () => void;
}) {
  return (
    <BottomSheet visible={visible} onClose={onClose} label="Filtros">
      <View className="flex-row items-center justify-between px-4 pb-2">
        <Text accessibilityRole="header" className="font-display text-2xl uppercase text-contrast">
          Filtros
        </Text>
        <Pressable onPress={onClear} className="h-11 justify-center px-1">
          <Text className="font-sans text-sm text-interaction">Limpar tudo</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerClassName="gap-4 px-4 pb-4">
        <Group title="Status">
          <Tile label="Todos" active={!status} onPress={() => onStatus(null)} stripe={`${palette.contrast}59`} />
          {statusOptions.map((option) => (
            <Tile key={option} label={statusLabel[option]} active={status === option} onPress={() => onStatus(option)} stripe={statusColors[option]} />
          ))}
        </Group>

        {(view || hideSeries !== undefined || grouped !== undefined) && (
          <Group title="Exibição">
            {view && (
              <>
                <Tile label="Lombadas" role="radio" active={view === "spines"} onPress={() => onView("spines")} />
                <Tile label="Capas" role="radio" active={view === "covers"} onPress={() => onView("covers")} />
              </>
            )}
            {grouped !== undefined && <Switch label="Agrupar por prateleira" checked={grouped} onChange={onGrouped} />}
            {hideSeries !== undefined && <Switch label="Sem séries" checked={hideSeries} onChange={onHideSeries} />}
          </Group>
        )}

        {sort && (
          <Group title="Ordem">
            {sortOptions.map((option) => (
              <Tile key={option.value} label={option.label} role="radio" active={sort === option.value} onPress={() => onSort(option.value)} />
            ))}
          </Group>
        )}
      </ScrollView>

      <View className="border-t border-contrast/10 px-4 pt-3">
        <Button label={resultLabel} onPress={onClose} />
      </View>
    </BottomSheet>
  );
}
