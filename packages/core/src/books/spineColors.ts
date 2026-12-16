/*
 * Paleta das lombadas: as cores que a pessoa escolhe (Book.spineColor e
 * Series.spineColor guardam o id) e as da cor automática. Separada de
 * spine.ts para o seletor e as actions não carregarem o resto.
 */

/*
 * Cores das lombadas (sem `darkest`, que some no fundo). Não usam as cores
 * dos status (interaction, danger, contrast): a fita de status de cada
 * lombada (SpineRibbon) precisa se destacar do livro. O id é o que fica
 * no banco.
 */
export const SPINE_COLORS = [
  { id: "secondary", label: "Ardósia", background: "var(--color-secondary)", foreground: "var(--color-contrast)" },
  { id: "primary", label: "Vinho escuro", background: "var(--color-primary)", foreground: "var(--color-contrast)" },
  { id: "sand", label: "Areia", background: "var(--color-spine-sand)", foreground: "var(--color-primary)" },
  {
    id: "teal",
    label: "Petróleo",
    background: "var(--color-interaction-contrast)",
    foreground: "var(--color-contrast)",
  },
  { id: "wine", label: "Ameixa seca", background: "var(--color-spine-wine)", foreground: "var(--color-contrast)" },
  { id: "umber", label: "Terra", background: "var(--color-spine-umber)", foreground: "var(--color-contrast)" },
  { id: "forest", label: "Musgo", background: "var(--color-spine-forest)", foreground: "var(--color-contrast)" },
  { id: "navy", label: "Marinho", background: "var(--color-spine-navy)", foreground: "var(--color-contrast)" },
  { id: "plum", label: "Berinjela", background: "var(--color-spine-plum)", foreground: "var(--color-contrast)" },
  { id: "ochre", label: "Ocre", background: "var(--color-spine-ochre)", foreground: "var(--color-primary)" },
] as const;

export type SpineColor = (typeof SPINE_COLORS)[number];

/*
 * A cor automática sorteia só entre as seis primeiras (as de antes da
 * escolha), para os livros sem escolha não mudarem de cor.
 */
export const AUTO_SPINE_COLORS = SPINE_COLORS.slice(0, 6);

/* Cor pelo id guardado; desconhecido ou vazio: undefined (automática). */
export function findSpineColor(id: unknown): SpineColor | undefined {
  return SPINE_COLORS.find((color) => color.id === id);
}
