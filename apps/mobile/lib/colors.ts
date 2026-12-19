import palette from "@/theme/palette";

/*
 * As cores do core vêm como variáveis do CSS do site ("var(--color-spine-
 * navy)"); aqui viram o valor da paleta.
 */
export function resolveColor(value: string) {
  const match = /^var\(--color-([a-z-]+)\)$/.exec(value.trim());

  if (!match) return value;

  return (palette as Record<string, string>)[match[1]] ?? palette.contrast;
}
