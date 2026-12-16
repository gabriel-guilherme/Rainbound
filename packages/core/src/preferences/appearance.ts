/*
 * Tema do site (Configurações → Aparência). "midnight" é um escuro em
 * azul-ardósia bem fundo; "system" segue o aparelho (claro ou o escuro padrão).
 * Vai também num cookie, que o app/layout.tsx lê para pôr o tema no
 * <html> antes da página aparecer.
 */
export const APPEARANCE_VALUES = ["dark", "midnight", "light", "system"] as const;

export type Appearance = (typeof APPEARANCE_VALUES)[number];

export const DEFAULT_APPEARANCE: Appearance = "dark";

export const THEME_COOKIE = "rainbound-theme";

export function isAppearance(value: unknown): value is Appearance {
  return APPEARANCE_VALUES.includes(value as Appearance);
}

export function parseAppearance(value: unknown): Appearance {
  return isAppearance(value) ? value : DEFAULT_APPEARANCE;
}
