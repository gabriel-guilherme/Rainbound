import type { WidgetLook, WidgetVariant } from "@rainbound/core/widgets/dashboardLayout";

/*
 * Props de todo widget: a versão do carrossel ("wide" em cima, "tall" embaixo)
 * e o visual. No app, o dono é sempre quem está logado.
 */
export type WidgetProps = {
  variant: WidgetVariant;
  look: WidgetLook;
};
