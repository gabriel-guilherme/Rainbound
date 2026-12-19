import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import {
  AREA_VARIANT,
  getWidgetLook,
  hasLooks,
  WIDGET_INFO,
  WIDGET_LOOK_LABEL,
  WIDGET_LOOKS,
  type DashboardLayout,
} from "@rainbound/core/dashboardLayout";
import { AREA_SHORT_LABEL, AREAS, canReceive, findTab, type WidgetSlot } from "@rainbound/core/dashboardLayoutEdits";

import BottomSheet from "@/components/common/BottomSheet";
import { tapFeedback } from "@/lib/haptics";
import type { useLayoutDraft } from "@/lib/widgets/useLayoutDraft";

/*
 * Opções do widget tocado no editor (o WidgetPanel do site, em gaveta):
 * visual, posição na aba, mover para outra aba e tirar. Tudo muda só o
 * rascunho; vale ao salvar o editor.
 */
export default function WidgetOptionsSheet({ editor }: { editor: ReturnType<typeof useLayoutDraft> }) {
  const slot = editor.selection;
  /* O último aberto: a gaveta continua com ele enquanto desce. */
  const [shown, setShown] = useState<{ slot: WidgetSlot; layout: DashboardLayout } | null>(null);

  if (slot && (shown?.slot !== slot || shown.layout !== editor.draft)) setShown({ slot, layout: editor.draft });

  const layout = shown?.layout;
  const current = shown?.slot;
  const tab = layout && current ? findTab(layout, current.area, current.tabId) : null;
  const widget = tab && current ? tab.widgets[current.index] : undefined;

  return (
    <BottomSheet visible={slot !== null} onClose={editor.clearSelection} label="Opções do widget">
      {layout && current && tab && widget && (
        <View className="gap-4 px-4 pb-2">
          <View className="gap-1">
            <Text className="font-sans text-[11px] uppercase tracking-[2px] text-danger">Selecionado</Text>
            <Text className="font-display text-[28px] uppercase text-contrast">{WIDGET_INFO[widget].label}</Text>
            <Text className="font-sans text-sm text-contrast/70">
              {AREA_SHORT_LABEL[current.area]} › aba {tab.label.trim() || "sem nome"} · versão {current.area === "top" ? "larga" : "lado a lado"}
            </Text>
          </View>

          {hasLooks(widget) && (
            <Group title="Visual">
              {WIDGET_LOOKS.map((look) => {
                const checked = getWidgetLook(tab, widget, AREA_VARIANT[current.area]) === look;

                return (
                  <Option key={look} label={WIDGET_LOOK_LABEL[look]} selected={checked} onPress={() => editor.setLook(look)} />
                );
              })}
            </Group>
          )}

          {tab.widgets.length > 1 && (
            <Group title="Posição na aba">
              <Option label={current.area === "top" ? "↑ Para cima" : "← Para a esquerda"} disabled={current.index === 0} onPress={() => editor.moveWithinTab(-1)} />
              <Option
                label={current.area === "top" ? "↓ Para baixo" : "→ Para a direita"}
                disabled={current.index === tab.widgets.length - 1}
                onPress={() => editor.moveWithinTab(1)}
              />
            </Group>
          )}

          <Group title="Mover para outra aba">
            {AREAS.flatMap((area) =>
              layout[area]
                .filter((target) => !(area === current.area && target.id === current.tabId))
                .map((target) => {
                  const full = !canReceive(target, widget);

                  return (
                    <Option
                      key={`${area}:${target.id}`}
                      label={`${AREA_SHORT_LABEL[area]} › ${target.label.trim() || "sem nome"}${full ? ` (${target.widgets.includes(widget) ? "já tem" : "cheia"})` : ""}`}
                      disabled={full}
                      onPress={() => editor.moveToTab(area, target.id)}
                    />
                  );
                }),
            )}
          </Group>

          <Pressable accessibilityRole="button" onPress={editor.removeSelected} className="min-h-11 justify-center self-start border border-danger/50 px-3.5">
            <Text className="font-sans text-sm text-danger">Tirar do Início</Text>
          </Pressable>
        </View>
      )}
    </BottomSheet>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-2">
      <Text className="font-sans text-[11px] uppercase tracking-[2px] text-contrast/60">{title}</Text>
      <View className="flex-row flex-wrap gap-1.5">{children}</View>
    </View>
  );
}

function Option({ label, onPress, selected = false, disabled = false }: { label: string; onPress: () => void; selected?: boolean; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={() => {
        tapFeedback();
        onPress();
      }}
      className={`min-h-11 justify-center px-3 ${selected ? "bg-contrast" : "border border-contrast/25"}`}
      style={{ opacity: disabled ? 0.4 : 1 }}
    >
      <Text className={`font-sans text-sm ${selected ? "text-primary" : "text-contrast"}`}>{label}</Text>
    </Pressable>
  );
}
