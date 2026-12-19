import * as Haptics from "expo-haptics";

/* Vibração leve ao marcar um item (seleção em massa). Sem suporte no aparelho, nada. */
export function tapFeedback() {
  void Haptics.selectionAsync().catch(() => {});
}

/* Vibração ao confirmar uma mudança (status, prateleira). */
export function confirmFeedback() {
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}
