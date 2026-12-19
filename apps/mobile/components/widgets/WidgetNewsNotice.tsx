import { Sparkles, X } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { WIDGET_INFO } from "@rainbound/core/dashboardLayout";
import { WIDGET_NEWS } from "@rainbound/core/widgetNews";

import { apiFetch } from "@/lib/api";
import palette from "@/theme/palette";

/* Nomes citados no aviso; o resto vira "e mais N". */
const NAMED = 3;

/*
 * Aviso de widgets novos (core/widgetNews.ts), acima dos widgets, como no
 * site. Dispensar esconde na hora e grava na conta
 * (PUT /v1/me/preferences/widget-news): não volta em nenhum aparelho até a
 * próxima atualização.
 */
export default function WidgetNewsNotice() {
  const [open, setOpen] = useState(true);

  if (!open) return null;

  const names = WIDGET_NEWS.widgets.map((widget) => WIDGET_INFO[widget].label);
  const rest = names.length - NAMED;

  const dismiss = () => {
    setOpen(false);
    void apiFetch("/v1/me/preferences/widget-news", { method: "PUT", json: { value: WIDGET_NEWS.id } }).catch(() => {});
  };

  return (
    <View accessibilityRole="alert" className="mx-4 flex-row items-start gap-2.5 border-l-4 border-danger bg-primary py-3 pl-3.5 pr-1">
      <Sparkles size={16} color={palette.danger} style={{ marginTop: 2 }} />
      <Text className="flex-1 font-sans text-[13px] leading-[18px] text-contrast/85">
        <Text className="font-sans-semibold text-contrast">{names.length === 1 ? "Widget novo" : `${names.length} widgets novos`}:</Text>{" "}
        {names.slice(0, NAMED).join(", ")}
        {rest > 0 && ` e mais ${rest}`}. Coloque pelo “Editar widgets” (os novos têm o selo “Novo”).
      </Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Dispensar o aviso de widgets novos" onPress={dismiss} className="h-11 w-11 items-center justify-center">
        <X size={14} color={palette.contrast} />
      </Pressable>
    </View>
  );
}
