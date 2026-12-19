import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { useWidget } from "./widgetContext";

/*
 * Moldura comum dos widgets do Início (a do site): fundo da tábua, título
 * grande e um atalho à direita. Segurar abre as ações do widget; com elas
 * abertas, o cartão fica marcado. `grow` (não `flex-1`): cresce a partir
 * da altura do conteúdo; com `flex-1` (base zero), no carrossel de cima,
 * que não tem altura fixa, o cartão ficava com altura zero e sumia.
 */
export default function WidgetCard({
  title,
  label,
  action,
  children,
}: {
  title?: string;
  /* Nome para leitores de tela quando não há título visível. */
  label?: string;
  /* Atalho à direita do título (ex.: "Ver todos"). */
  action?: { label: string; onPress: () => void };
  children: ReactNode;
}) {
  const { openActions, active } = useWidget();

  return (
    <Pressable
      onLongPress={openActions}
      delayLongPress={350}
      accessibilityLabel={title ?? label}
      accessibilityHint="Segure para ver as ações do widget"
      accessibilityActions={[{ name: "longpress", label: "Ações do widget" }]}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === "longpress") openActions();
      }}
      className={`grow gap-3.5 bg-primary p-4 ${active ? "border-2 border-danger" : "border-2 border-transparent"}`}
      style={active ? { transform: [{ scale: 0.98 }] } : undefined}
    >
      {(title || action) && (
        <View className="flex-row items-baseline justify-between gap-3">
          {title && (
            <Text accessibilityRole="header" numberOfLines={1} className="shrink font-display text-[28px] uppercase leading-[30px] text-contrast">
              {title}
            </Text>
          )}

          {action && (
            <Pressable accessibilityRole="link" onPress={action.onPress} hitSlop={10} className="shrink-0">
              <Text className="font-sans text-[11px] uppercase tracking-[2px] text-contrast/70">{action.label}</Text>
            </Pressable>
          )}
        </View>
      )}

      {children}
    </Pressable>
  );
}
