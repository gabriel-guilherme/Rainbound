import { ArrowDown, ArrowUp, Plus, X } from "lucide-react-native";
import { useState, type ReactNode } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HOME_SECTION_IDS, HOME_SECTION_INFO, type HomeSectionId } from "@rainbound/core/homeSections";

import { confirmFeedback, tapFeedback } from "@/lib/haptics";
import { sectionsActions } from "@/lib/home/sections";
import palette from "@/theme/palette";

/*
 * "Editar seções" em tela cheia (o desenho do canvas e a janela do site):
 * as seções na página, na ordem, com subir, descer e tirar; o catálogo
 * para colocar de volta; Restaurar padrão, Cancelar e Salvar. Nada muda
 * até salvar; vale só para este aparelho.
 */
export default function HomeSectionsEditor({ visible, sections, onClose }: { visible: boolean; sections: HomeSectionId[]; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState(sections);
  const [opened, setOpened] = useState(false);

  /* Cada vez que abre, começa do que está na página. */
  if (visible && !opened) {
    setOpened(true);
    setDraft(sections);
  }

  if (!visible && opened) setOpened(false);

  const move = (index: number, direction: -1 | 1) => {
    tapFeedback();
    setDraft((current) => {
      const next = [...current];
      const target = index + direction;

      [next[index], next[target]] = [next[target], next[index]];

      return next;
    });
  };

  const finish = (action: () => void) => {
    confirmFeedback();
    action();
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View className="flex-1 bg-primary" style={{ paddingTop: insets.top }}>
        <View className="flex-row items-start justify-between gap-3 border-b border-contrast/10 px-4 pb-3.5 pt-4">
          <View className="shrink gap-1">
            <Text accessibilityRole="header" className="font-display text-[30px] uppercase text-contrast">
              Editar seções
            </Text>
            <Text className="font-sans text-xs text-contrast/75">As faixas largas no fim do Início. Vale só para este aparelho.</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={onClose} className="h-11 w-11 items-center justify-center border border-contrast/30">
            <X size={18} color={palette.contrast} />
          </Pressable>
        </View>

        <ScrollView contentContainerClassName="gap-2.5 p-4">
          <Text className="font-sans text-[11px] uppercase tracking-[2px] text-contrast/70">Na página, nesta ordem</Text>

          {draft.length === 0 && <Text className="py-3 font-sans text-sm text-contrast/70">Nenhuma seção. Adicione pelo catálogo.</Text>}

          {draft.map((id, index) => {
            const label = HOME_SECTION_INFO[id].label;

            return (
              <View key={id} className="flex-row items-center gap-0.5 bg-darkest py-1 pl-3 pr-1">
                <Text className="flex-1 font-sans-medium text-sm text-contrast">{label}</Text>
                <ToolButton label={`Subir ${label}`} disabled={index === 0} onPress={() => move(index, -1)}>
                  <ArrowUp size={16} color={palette.contrast} />
                </ToolButton>
                <ToolButton label={`Descer ${label}`} disabled={index === draft.length - 1} onPress={() => move(index, 1)}>
                  <ArrowDown size={16} color={palette.contrast} />
                </ToolButton>
                <ToolButton
                  label={`Tirar ${label}`}
                  onPress={() => {
                    tapFeedback();
                    setDraft((current) => current.filter((item) => item !== id));
                  }}
                >
                  <X size={16} color={palette.contrast} />
                </ToolButton>
              </View>
            );
          })}

          <Text className="mt-3.5 font-sans text-[11px] uppercase tracking-[2px] text-contrast/70">Catálogo de seções</Text>

          {HOME_SECTION_IDS.map((id) => {
            const onPage = draft.includes(id);

            return (
              <View key={id} className="flex-row items-start gap-2.5 bg-contrast/5 p-3">
                <View className="flex-1 gap-1">
                  <Text className="font-sans-semibold text-sm text-contrast">{HOME_SECTION_INFO[id].label}</Text>
                  <Text className="font-sans text-xs leading-[17px] text-contrast/75">{HOME_SECTION_INFO[id].description}</Text>
                </View>

                {onPage ? (
                  <View className="bg-interaction/60 px-2 py-1">
                    <Text className="font-sans text-[11px] text-contrast">Na página</Text>
                  </View>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Adicionar ${HOME_SECTION_INFO[id].label}`}
                    onPress={() => {
                      tapFeedback();
                      setDraft((current) => [...current, id]);
                    }}
                    className="min-h-9 flex-row items-center gap-1 bg-contrast/10 px-2.5"
                  >
                    <Plus size={14} color={palette.contrast} />
                    <Text className="font-sans text-xs text-contrast">Adicionar</Text>
                  </Pressable>
                )}
              </View>
            );
          })}
        </ScrollView>

        <View className="flex-row items-center gap-2 border-t border-contrast/10 px-4 pt-3" style={{ paddingBottom: insets.bottom + 12 }}>
          <Pressable accessibilityRole="button" onPress={() => finish(sectionsActions.reset)} className="h-11 flex-1 justify-center">
            <Text className="font-sans text-[13px] text-contrast/85">Restaurar padrão</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={onClose} className="h-11 justify-center border-2 border-contrast/30 px-3.5">
            <Text className="font-display text-[17px] uppercase text-contrast">Cancelar</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => finish(() => sectionsActions.save(draft))} className="h-11 justify-center bg-danger px-4">
            <Text className="font-display text-[17px] uppercase text-primary">Salvar</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function ToolButton({ label, disabled = false, onPress, children }: { label: string; disabled?: boolean; onPress: () => void; children: ReactNode }) {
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
      {children}
    </Pressable>
  );
}
