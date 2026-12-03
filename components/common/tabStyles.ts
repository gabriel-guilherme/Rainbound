/*
 * Visual das abas grandes (fonte dos títulos, em maiúsculas): as de link
 * (PageTabs: Pessoas, Explorar, seguidores do perfil) e as de botão do
 * carrossel do Início (WidgetSection). `surface` é o fundo onde a aba
 * fica: na página o hover é bg-primary; sobre um painel bg-primary (o
 * modal de seguidores), bg-secondary.
 */
export type TabSurface = "page" | "panel";

export function tabClass(active: boolean, surface: TabSurface = "page") {
  const idle = surface === "panel" ? "hover:bg-secondary" : "hover:bg-primary";

  return `px-3 py-1.5 font-display text-lg font-bold uppercase tracking-wide transition-colors ${
    active ? "bg-contrast text-primary" : `text-contrast/70 hover:text-contrast ${idle}`
  }`;
}
