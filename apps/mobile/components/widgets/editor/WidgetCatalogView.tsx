import { ArrowLeft } from "lucide-react-native";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { WIDGET_INFO, type DashboardArea, type DashboardLayout, type WidgetId } from "@rainbound/core/dashboardLayout";
import { AREA_SHORT_LABEL, findTab, placesOf, WIDGET_CATALOG } from "@rainbound/core/dashboardLayoutEdits";
import { isNewWidget } from "@rainbound/core/widgetNews";

import palette from "@/theme/palette";

/*
 * Catálogo para adicionar um widget na aba aberta (o WidgetCatalog do
 * site), por cima do editor: os grupos, a descrição, o selo "Novo" e onde
 * mais o widget já está. Os que já estão na aba ficam desativados.
 */
export default function WidgetCatalogView({
  layout,
  target,
  onAdd,
  onClose,
}: {
  layout: DashboardLayout;
  target: { area: DashboardArea; tabId: string };
  onAdd: (widget: WidgetId) => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const tab = findTab(layout, target.area, target.tabId);

  if (!tab) return null;

  return (
    <View accessibilityViewIsModal className="absolute inset-0 bg-primary" style={{ paddingTop: insets.top }}>
      <View className="flex-row items-center gap-2 border-b border-contrast/10 px-3 py-3">
        <Pressable accessibilityRole="button" accessibilityLabel="Voltar ao editor" onPress={onClose} className="h-11 w-11 items-center justify-center">
          <ArrowLeft size={20} color={palette.contrast} />
        </Pressable>
        <View className="shrink">
          <Text accessibilityRole="header" className="font-display text-2xl uppercase text-contrast">
            Adicionar widget
          </Text>
          <Text className="font-sans text-xs text-contrast/70">
            Em {AREA_SHORT_LABEL[target.area]} › {tab.label.trim() || "sem nome"}
          </Text>
        </View>
      </View>

      <ScrollView contentContainerClassName="gap-5 p-4" contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        {WIDGET_CATALOG.map((group) => (
          <View key={group.title} className="gap-2">
            <Text className="font-sans text-[11px] uppercase tracking-[2px] text-contrast/60">{group.title}</Text>

            {group.widgets.map((widget) => {
              const inTab = tab.widgets.includes(widget);
              const elsewhere = placesOf(layout, widget, target);
              const note = inTab ? "Já está nesta aba" : elsewhere.length > 0 ? `Também em ${elsewhere.join(", ")}` : "Adicionar";

              return (
                <Pressable
                  key={widget}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: inTab }}
                  accessibilityLabel={`${WIDGET_INFO[widget].label}${isNewWidget(widget) ? ", novo" : ""}. ${WIDGET_INFO[widget].description} ${note}`}
                  disabled={inTab}
                  onPress={() => onAdd(widget)}
                  className="gap-1 bg-secondary p-3"
                  style={{ opacity: inTab ? 0.45 : 1 }}
                >
                  <View className="flex-row flex-wrap items-center gap-2">
                    <Text className="font-sans-semibold text-sm text-contrast">{WIDGET_INFO[widget].label}</Text>
                    {isNewWidget(widget) && (
                      <View className="bg-danger px-1.5 py-px">
                        <Text className="font-sans-bold text-[10px] uppercase tracking-[1.5px] text-primary">Novo</Text>
                      </View>
                    )}
                  </View>
                  <Text className="font-sans text-xs leading-[17px] text-contrast/75">{WIDGET_INFO[widget].description}</Text>
                  <Text className={`font-sans text-xs ${inTab || elsewhere.length > 0 ? "text-contrast/70" : "text-danger"}`}>{note}</Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
