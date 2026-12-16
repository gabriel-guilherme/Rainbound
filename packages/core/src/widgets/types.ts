import type { WidgetLook, WidgetVariant } from "../dashboardLayout";

/*
 * O que todo carregador de widget recebe (a API monta: o dono, o fuso dele
 * e se quem vê é o dono). Mesma forma das props dos widgets no web.
 */
export type WidgetDataProps = {
  variant: WidgetVariant;
  look: WidgetLook;
  owner: { id: string; timeZone: string };
  isOwner: boolean;
  /* Quem vê (conta aprovada), para o que depende dela (ex.: curtidas). */
  viewerId: string | null;
};
