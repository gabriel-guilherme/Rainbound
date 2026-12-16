/*
 * Visual das abas grandes (fonte dos títulos, em maiúsculas): as de link
 * (PageTabs: Pessoas, Explorar, seguidores do perfil) e as de botão do
 * carrossel do Início (WidgetSection). `surface` é o fundo onde a aba
 * fica: na página o hover é bg-primary; sobre um painel bg-primary (o
 * modal de seguidores), bg-secondary. O fundo da ativa é a TabMark
 * (TAB_MARK_CLASS), que desliza de uma aba para a outra; o texto vai num
 * <span className="relative"> para ficar por cima dela.
 */
export type TabSurface = "page" | "panel";

export function tabClass(active: boolean, surface: TabSurface = "page") {
  const idle = surface === "panel" ? "hover:bg-secondary" : "hover:bg-primary";

  return `relative px-3 py-1.5 font-display text-lg font-bold uppercase tracking-wide transition-colors ${
    active ? "text-primary" : `text-contrast/70 hover:text-contrast ${idle}`
  }`;
}

/* Fundo da aba ativa (TabMark). */
export const TAB_MARK_CLASS = "inset-0 bg-contrast";
