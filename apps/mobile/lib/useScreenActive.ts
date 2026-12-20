import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";

/*
 * A aba em foco e o app em primeiro plano. As abas ficam montadas; sem isso, a
 * chuva do Início animaria escondida.
 */
export function useScreenActive() {
  const [focused, setFocused] = useState(true);
  const [foreground, setForeground] = useState(AppState.currentState === "active");

  useFocusEffect(
    useCallback(() => {
      setFocused(true);

      return () => setFocused(false);
    }, []),
  );

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => setForeground(state === "active"));

    return () => subscription.remove();
  }, []);

  return focused && foreground;
}
