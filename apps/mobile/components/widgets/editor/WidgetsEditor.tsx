import { X } from "lucide-react-native";
import { useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { DashboardLayout } from "@rainbound/core/dashboardLayout";
import { AREAS } from "@rainbound/core/dashboardLayoutEdits";

import { confirmFeedback } from "@/lib/haptics";
import { layoutActions } from "@/lib/widgets/layout";
import { useLayoutDraft } from "@/lib/widgets/useLayoutDraft";
import palette from "@/theme/palette";

import EditorAreaSection from "./EditorAreaSection";
import WidgetCatalogView from "./WidgetCatalogView";
import WidgetOptionsSheet from "./WidgetOptionsSheet";

/*
 * "Widgets do Início" em tela cheia (o desenho do canvas e o
 * DashboardEditor do site): os dois carrosséis com as abas e os widgets,
 * as opções do widget tocado (gaveta) e o catálogo para adicionar.
 * Nada muda até salvar; vale só para este aparelho.
 */
export default function WidgetsEditor({ visible, layout, onClose }: { visible: boolean; layout: DashboardLayout; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const editor = useLayoutDraft(layout);
  const [opened, setOpened] = useState(false);

  /* Cada vez que abre, o rascunho começa do que está no Início. */
  if (visible && !opened) {
    setOpened(true);
    editor.reset(layout);
  }

  if (!visible && opened) setOpened(false);

  const finish = (action: () => void) => {
    confirmFeedback();
    action();
    onClose();
  };

  /* Voltar do Android: primeiro fecha o catálogo ou as opções. */
  const back = () => {
    if (editor.catalogTarget) editor.closeCatalog();
    else if (editor.selection) editor.clearSelection();
    else onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={back} statusBarTranslucent>
      <View className="flex-1 bg-primary" style={{ paddingTop: insets.top }}>
        <View className="flex-row items-start justify-between gap-3 border-b border-contrast/10 px-4 pb-3.5 pt-4">
          <View className="shrink gap-1">
            <Text accessibilityRole="header" className="font-display text-[30px] uppercase text-contrast">
              Widgets do Início
            </Text>
            <Text className="font-sans text-xs text-contrast/75">Vale só para este aparelho</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={onClose} className="h-11 w-11 items-center justify-center">
            <X size={18} color={palette.contrast} />
          </Pressable>
        </View>

        <ScrollView contentContainerClassName="gap-6 px-4 py-4">
          <Text className="font-sans text-sm leading-5 text-contrast/85">Assim fica o seu Início. Toque num widget para mudar o visual, mover ou tirar.</Text>
          {AREAS.map((area) => (
            <EditorAreaSection key={area} area={area} editor={editor} />
          ))}
        </ScrollView>

        <View className="flex-row items-center gap-2 border-t border-contrast/10 px-4 pt-3" style={{ paddingBottom: insets.bottom + 12 }}>
          <Pressable accessibilityRole="button" onPress={() => finish(layoutActions.reset)} className="h-11 flex-1 justify-center">
            <Text className="font-sans text-[13px] text-contrast/85">Restaurar padrão</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={onClose} className="h-11 justify-center border-2 border-contrast/30 px-3.5">
            <Text className="font-display text-[17px] uppercase text-contrast">Cancelar</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !editor.isValid }}
            disabled={!editor.isValid}
            onPress={() => finish(() => layoutActions.save(editor.draft))}
            className="h-11 justify-center bg-danger px-4"
            style={{ opacity: editor.isValid ? 1 : 0.5 }}
          >
            <Text className="font-display text-[17px] uppercase text-primary">Salvar</Text>
          </Pressable>
        </View>
        {!editor.isValid && (
          <Text className="absolute left-4 right-4 font-sans text-xs text-danger" style={{ bottom: insets.bottom + 68 }}>
            Toda aba precisa de um nome (até 24 letras).
          </Text>
        )}

        {editor.catalogTarget && (
          <WidgetCatalogView layout={editor.draft} target={editor.catalogTarget} onAdd={editor.addFromCatalog} onClose={editor.closeCatalog} />
        )}
      </View>

      <WidgetOptionsSheet editor={editor} />
    </Modal>
  );
}
