import type { WidgetLook, WidgetVariant } from "@rainbound/core/dashboardLayout";

/*
 * Props de todo widget do app: a versão do carrossel em que ele está
 * ("wide" em cima, "tall" embaixo) e o visual escolhido (capa ou lombada).
 * No app, o dono é sempre quem está logado (o perfil vem depois).
 */
export type WidgetProps = {
  variant: WidgetVariant;
  look: WidgetLook;
};
