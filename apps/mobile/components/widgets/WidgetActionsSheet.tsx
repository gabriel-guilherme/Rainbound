import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import {
  AREA_VARIANT,
  getWidgetLook,
  hasLooks,
  MAX_WIDGETS_PER_TAB,
  WIDGET_INFO,
  WIDGET_LOOK_LABEL,
  WIDGET_LOOKS,
  type DashboardArea,
  type DashboardLayout,
} from "@rainbound/core/dashboardLayout";

import BottomSheet from "@/components/common/BottomSheet";
import { confirmFeedback, tapFeedback } from "@/lib/haptics";
import { DURATION } from "@/lib/motion";
import { layoutActions, tabsThatFit, type WidgetPlace } from "@/lib/widgets/layout";
import palette from "@/theme/palette";

const AREA_NAME: Record<DashboardArea, string> = { top: "em cima", bottom: "embaixo" };

/*
 * Ações de um widget, ao segurá-lo (o desenho "Widgets por gesto"): o
 * visual (capa ou lombada, nos que têm os dois), mover para outra aba,
 * tirar do Início e abrir o editor. Tudo vale na hora e fica guardado no
 * aparelho.
 */
export default function WidgetActionsSheet({
  place,
  layout,
  onClose,
  onEditAll,
}: {
  place: WidgetPlace | null;
  layout: DashboardLayout;
  onClose: () => void;
  /* "Editar todos os widgets": abre o editor. */
  onEditAll: () => void;
}) {
  const [moving, setMoving] = useState(false);
  /* O último lugar aberto: a gaveta continua com o conteúdo enquanto desce. */
  const [shown, setShown] = useState(place);

  if (place && place !== shown) setShown(place);

  const close = () => {
    onClose();
    setMoving(false);
  };

  const tab = shown ? layout[shown.area].find((item) => item.id === shown.tabId) : undefined;

  return (
    <BottomSheet visible={place !== null} onClose={close} label="Ações do widget">
      {shown && tab && (
        <View className="pb-1">
          <View className="gap-1 px-4 pb-3">
            <Text className="font-display text-2xl uppercase text-contrast">{WIDGET_INFO[shown.widget].label}</Text>
            <Text className="font-sans text-xs text-contrast/70">
              Aba “{tab.label}”, {AREA_NAME[shown.area]}
            </Text>
          </View>

          {moving ? (
            <MoveList place={shown} layout={layout} onBack={() => setMoving(false)} onDone={close} />
          ) : (
            <>
              {hasLooks(shown.widget) && (
                <View className="flex-row items-center justify-between border-b border-contrast/10 px-4 pb-3.5 pt-1.5">
                  <Text className="font-sans-medium text-[15px] text-contrast">Visual</Text>
                  <View accessibilityRole="radiogroup" accessibilityLabel="Visual" className="flex-row border border-contrast/25">
                    {WIDGET_LOOKS.map((look) => {
                      const checked = getWidgetLook(tab, shown.widget, AREA_VARIANT[shown.area]) === look;

                      return (
                        <Pressable
                          key={look}
                          accessibilityRole="radio"
                          accessibilityState={{ checked }}
                          onPress={() => {
                            if (checked) return;

                            tapFeedback();
                            layoutActions.setLook(shown, look);
                          }}
                          className={`h-11 justify-center px-3.5 ${checked ? "bg-contrast" : ""}`}
                        >
                          <Text className={`font-sans text-[13px] ${checked ? "text-primary" : "text-contrast"}`}>{WIDGET_LOOK_LABEL[look]}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              )}

              <Option label="Mover para outra aba" chevron onPress={() => setMoving(true)} />
              <Option
                label="Tirar do Início"
                onPress={() => {
                  confirmFeedback();
                  layoutActions.remove(shown);
                  close();
                }}
              />
              <Option
                label="Editar todos os widgets"
                chevron
                onPress={() => {
                  close();
                  /* Espera a gaveta descer: abrir outra janela durante o fechamento falha no iPhone. */
                  setTimeout(onEditAll, DURATION + 40);
                }}
              />
            </>
          )}
        </View>
      )}
    </BottomSheet>
  );
}

function MoveList({ place, layout, onBack, onDone }: { place: WidgetPlace; layout: DashboardLayout; onBack: () => void; onDone: () => void }) {
  const targets = tabsThatFit(layout, place.widget);

  return (
    <View>
      <Pressable accessibilityRole="button" onPress={onBack} className="min-h-11 flex-row items-center gap-1 self-start px-4">
        <ChevronLeft size={16} color={`${palette.contrast}bf`} />
        <Text className="font-sans text-sm text-contrast/75">Ações</Text>
      </Pressable>

      {targets.length === 0 ? (
        <Text className="px-4 py-3 font-sans text-sm text-contrast/70">
          Nenhuma aba com espaço: cada aba leva até {MAX_WIDGETS_PER_TAB} widgets.
        </Text>
      ) : (
        targets.map(({ area, tab }) => (
          <Option
            key={tab.id}
            label={`${tab.label} · ${AREA_NAME[area]}`}
            onPress={() => {
              confirmFeedback();
              layoutActions.move(place, { area, tabId: tab.id });
              onDone();
            }}
          />
        ))
      )}
    </View>
  );
}

function Option({ label, onPress, chevron = false }: { label: string; onPress: () => void; chevron?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="min-h-[52px] flex-row items-center justify-between border-b border-contrast/10 px-4 active:bg-contrast/5"
    >
      <Text className="font-sans-medium text-[15px] text-contrast">{label}</Text>
      {chevron && <ChevronRight size={16} color={`${palette.contrast}99`} />}
    </Pressable>
  );
}
