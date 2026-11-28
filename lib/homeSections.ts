/*
 * Seções da home logada: faixas de largura inteira embaixo da coluna da
 * janela e dos widgets, com catálogo próprio (não são os widgets do
 * Início). Ficam num cookie por aparelho, como a arrumação dos widgets.
 * Usado no servidor e no editor (cliente): sem imports de servidor aqui.
 */

export const HOME_SECTIONS_COOKIE = "rainbound-home-sections";

export const HOME_SECTION_IDS = ["thoughts", "recent"] as const;

export type HomeSectionId = (typeof HOME_SECTION_IDS)[number];

export const HOME_SECTION_INFO: Record<HomeSectionId, { label: string; description: string }> = {
  thoughts: {
    label: "Pequenos pensamentos",
    description: "Trechos das notas dos seus livros, sorteados a cada visita.",
  },
  recent: {
    label: "Adicionados recentemente",
    description: "Os últimos livros que chegaram, numa prateleira.",
  },
};

export const DEFAULT_HOME_SECTIONS: HomeSectionId[] = ["thoughts", "recent"];

export function isHomeSectionId(value: unknown): value is HomeSectionId {
  return HOME_SECTION_IDS.includes(value as HomeSectionId);
}

/* Lista sem repetidos e só com seções conhecidas; outra coisa vira null. */
export function parseHomeSections(value: unknown): HomeSectionId[] | null {
  if (!Array.isArray(value)) return null;

  return [...new Set(value.filter(isHomeSectionId))];
}

export function readHomeSections(cookieValue: string | undefined): HomeSectionId[] {
  if (!cookieValue) return DEFAULT_HOME_SECTIONS;

  try {
    return parseHomeSections(JSON.parse(cookieValue)) ?? DEFAULT_HOME_SECTIONS;
  } catch {
    return DEFAULT_HOME_SECTIONS;
  }
}
