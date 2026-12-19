import palette from "@/theme/palette";

/*
 * As cores do core vêm como variáveis do CSS do site ("var(--color-spine-navy)",
 * em books/spineColors.ts). No app, viram o valor da paleta (theme/palette.js,
 * as mesmas cores); o que já é uma cor passa direto.
 */
export function resolveColor(value: string) {
  const match = /^var\(--color-([a-z-]+)\)$/.exec(value.trim());

  if (!match) return value;

  return (palette as Record<string, string>)[match[1]] ?? palette.contrast;
}
