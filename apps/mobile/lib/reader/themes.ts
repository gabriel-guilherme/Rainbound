import type { ReaderThemeValue } from "@rainbound/core/preferences/rules";

/*
 * Cores dos temas do leitor (Noite, Sépia, Claro), as mesmas do site
 * (`[data-reader-theme]` em apps/web/app/styles/reader.css). Mudou lá: mudar
 * aqui também.
 */
export type ReaderColors = {
  /* Fundo da leitura, do cabeçalho e do rodapé. */
  page: string;
  /* Cor "primary" do tema (texto sobre o destaque). */
  bar: string;
  line: string;
  text: string;
  accent: string;
  danger: string;
  /* Ícones da barra de status do sistema sobre o tema (para quando o leitor controlar a barra). */
  statusBar: "light" | "dark";
  /* Força da sombra embaixo do cabeçalho (--reader-header-shadow do site). */
  shadow: number;
};

export const READER_COLORS: Record<ReaderThemeValue, ReaderColors> = {
  night: { page: "#080c0d", bar: "#27191c", line: "#2d3839", text: "#e0e4ce", accent: "#6e9987", danger: "#d4a09a", statusBar: "light", shadow: 0.45 },
  sepia: { page: "#efe4cc", bar: "#e3d4b4", line: "#d6c5a2", text: "#3a2e22", accent: "#4f7565", danger: "#9a4b3c", statusBar: "dark", shadow: 0.18 },
  light: { page: "#f6f5f0", bar: "#e8e6dd", line: "#dad8ce", text: "#1f2424", accent: "#3f6b5c", danger: "#a24a3e", statusBar: "dark", shadow: 0.18 },
};

/* A cor com transparência (como `text-contrast/80` no site). */
export function alpha(hex: string, opacity: number) {
  return `${hex}${Math.round(opacity * 255).toString(16).padStart(2, "0")}`;
}
