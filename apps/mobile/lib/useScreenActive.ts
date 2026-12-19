import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";

/*
 * A tela está à vista: a aba em foco e o app em primeiro plano. As abas
 * ficam montadas ao trocar; sem isso, a chuva do Início continuaria
 * animando escondida, gastando bateria.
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
