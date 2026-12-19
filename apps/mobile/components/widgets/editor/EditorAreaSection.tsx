import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from "lucide-react-native";
import { useState, type ReactNode } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";

import {
  AREA_VARIANT,
  getWidgetLook,
  hasLooks,
  MAX_TAB_LABEL_LENGTH,
  MAX_TABS_PER_AREA,
  MAX_WIDGETS_PER_TAB,
  WIDGET_INFO,
  WIDGET_LOOK_LABEL,
  type DashboardArea,
} from "@rainbound/core/dashboardLayout";

import { tapFeedback } from "@/lib/haptics";
import type { useLayoutDraft } from "@/lib/widgets/useLayoutDraft";
import palette from "@/theme/palette";

const AREA_TITLE: Record<DashboardArea, { title: string; note: string }> = {
  top: { title: "Em cima — versão larga", note: `Até ${MAX_WIDGETS_PER_TAB} por aba, um embaixo do outro` },
  bottom: { title: "Embaixo — lado a lado", note: `Até ${MAX_WIDGETS_PER_TAB} por aba, lado a lado` },
};

/*
 * Um carrossel no editor (o desenho "Widgets do Início"): as abas em
 * botões com "+ Aba"; a aba aberta com renomear, mover e apagar, e os
 * widgets dela no formato que terão (tocar abre as opções do widget).
 */
export default function EditorAreaSection({ area, editor }: { area: DashboardArea; editor: ReturnType<typeof useLayoutDraft> }) {
  const tabs = editor.draft[area];
  const tab = editor.currentTabOf(area);
  const index = tab ? tabs.indexOf(tab) : -1;
  const [renaming, setRenaming] = useState(false);
  const wide = area === "top";

  return (
    <View className="gap-2.5">
      <View>
        <Text accessibilityRole="header" className="font-display text-[22px] uppercase text-contrast">
          {AREA_TITLE[area].title}
        </Text>
        <Text className="mt-1 font-sans text-xs text-contrast/70">{AREA_TITLE[area].note}</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-1.5">
        {tabs.map((item) => {
          const selected = item.id === tab?.id;

          return (
            <Pressable
              key={item.id}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => {
                tapFeedback();
                setRenaming(false);
                editor.pickTab(area, item.id);
              }}
              className={`h-11 justify-center px-3 ${selected ? "bg-contrast" : ""}`}
            >
              <Text className={`font-display text-base uppercase ${selected ? "text-primary" : "text-contrast/80"}`}>{item.label.trim() || "sem nome"}</Text>
            </Pressable>
          );
        })}
        {tabs.length < MAX_TABS_PER_AREA && (
          <Pressable accessibilityRole="button" onPress={() => editor.addTab(area)} className="h-11 justify-center border border-dashed border-contrast/40 px-3">
            <Text className="font-sans text-[13px] text-contrast/85">+ Aba</Text>
          </Pressable>
        )}
      </ScrollView>

      {tab ? (
        <View className="gap-2 bg-[#1f1416] p-2.5">
          <View className="flex-row items-center gap-0.5">
            {renaming ? (
              <TextInput
                autoFocus
                value={tab.label}
                maxLength={MAX_TAB_LABEL_LENGTH}
                onChangeText={(text) => editor.renameTab(area, text)}
                onSubmitEditing={() => setRenaming(false)}
                onBlur={() => setRenaming(false)}
                accessibilityLabel="Nome da aba"
                returnKeyType="done"
                placeholder="Nome da aba"
                placeholderTextColor={`${palette.contrast}66`}
                className="h-11 flex-1 border border-contrast/30 px-2.5 font-sans text-sm text-contrast"
              />
            ) : (
              <Text numberOfLines={1} className="flex-1 font-sans text-xs text-contrast/75">
                Aba “{tab.label.trim() || "sem nome"}”
              </Text>
            )}
            <Tool label="Renomear a aba" onPress={() => setRenaming((value) => !value)}>
              <Pencil size={15} color={palette.contrast} />
            </Tool>
            <Tool label="Mover a aba para a esquerda" disabled={index <= 0} onPress={() => editor.moveTab(area, -1)}>
              <ChevronLeft size={16} color={palette.contrast} />
            </Tool>
            <Tool label="Mover a aba para a direita" disabled={index >= tabs.length - 1} onPress={() => editor.moveTab(area, 1)}>
              <ChevronRight size={16} color={palette.contrast} />
            </Tool>
            <Tool label="Apagar a aba" onPress={() => editor.deleteTab(area)}>
              <Trash2 size={15} color={palette.contrast} />
            </Tool>
          </View>

          <View className={wide ? "gap-2" : "flex-row flex-wrap gap-2"}>
            {tab.widgets.map((widget, widgetIndex) => {
              const look = hasLooks(widget) ? WIDGET_LOOK_LABEL[getWidgetLook(tab, widget, AREA_VARIANT[area])] : null;

              return (
                <Pressable
                  key={widget}
                  accessibilityRole="button"
                  accessibilityLabel={`${WIDGET_INFO[widget].label}${look ? `, visual ${look}` : ""}. Opções`}
                  onPress={() => {
                    tapFeedback();
                    editor.selectWidget(area, widgetIndex);
                  }}
                  className={`gap-2 bg-[#2f3d3e] p-3 ${wide ? "min-h-16" : "min-h-[90px]"}`}
                  style={wide ? undefined : { width: "48.5%" }}
                >
                  <View className="flex-row items-start justify-between gap-2">
                    <Text numberOfLines={2} className="shrink font-display text-lg uppercase leading-5 text-contrast">
                      {WIDGET_INFO[widget].label}
                    </Text>
                    {look && <Text className="font-sans text-[10px] uppercase tracking-[1.2px] text-contrast/75">{look}</Text>}
                  </View>
                  <Text numberOfLines={wide ? 1 : 2} className="font-sans text-xs text-contrast/60">
                    {WIDGET_INFO[widget].description}
                  </Text>
                </Pressable>
              );
            })}

            {tab.widgets.length < MAX_WIDGETS_PER_TAB && (
              <Pressable
                accessibilityRole="button"
                onPress={() => editor.openCatalog(area)}
                className={`flex-row items-center justify-center gap-2 border border-dashed border-contrast/35 ${wide ? "min-h-14" : "min-h-[90px]"}`}
                style={wide ? undefined : { width: "48.5%" }}
              >
                <Plus size={16} color={palette.contrast} />
                <Text className="font-sans text-[13px] text-contrast/85">Adicionar widget</Text>
              </Pressable>
            )}
          </View>
        </View>
      ) : (
        <Text className="font-sans text-sm text-contrast/70">Nenhuma aba aqui. Use “+ Aba” para criar.</Text>
      )}
    </View>
  );
}

function Tool({ label, disabled = false, onPress, children }: { label: string; disabled?: boolean; onPress: () => void; children: ReactNode }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        tapFeedback();
        onPress();
      }}
      className="h-11 w-10 items-center justify-center"
      style={{ opacity: disabled ? 0.35 : 1 }}
    >
      {children}
    </Pressable>
  );
}
