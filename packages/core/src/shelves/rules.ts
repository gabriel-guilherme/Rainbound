import { normalizeText } from "../common/keys";

/*
 * Prateleiras criadas pela pessoa (modelo Shelf): limites do nome e da
 * descrição e as cores possíveis. Compartilhado entre o formulário e a
 * API.
 */

export const SHELF_NAME_MAX = 40;
export const SHELF_DESCRIPTION_MAX = 120;

export const SHELF_COLORS = [
  { value: "#6e9987", label: "Verde" },
  { value: "#a8c4a0", label: "Verde-claro" },
  { value: "#d4a09a", label: "Rosa" },
  { value: "#b9b3a0", label: "Areia" },
  { value: "#114d4d", label: "Petróleo", title: "#5fa3a3" },
  { value: "#5b4a3e", label: "Terra", title: "#b39579" },
  { value: "#3e3034", label: "Vinho", title: "#b98d97" },
] as const;

export const DEFAULT_SHELF_COLOR = SHELF_COLORS[0].value;

/*
 * Cor do título da prateleira. As cores escuras (Petróleo, Terra, Vinho)
 * sumiriam no fundo escuro; o título usa um tom claro da mesma cor.
 */
export function shelfTitleColor(color: string): string {
  const option = SHELF_COLORS.find((item) => item.value === color);

  return option && "title" in option ? option.title : color;
}

export function isShelfColor(value: unknown): value is string {
  return SHELF_COLORS.some((color) => color.value === value);
}

export type ShelfSummary = {
  id: number;
  name: string;
  description: string | null;
  color: string;
};

export type ShelfInput = {
  name: string;
  /* Nome normalizado (Shelf.nameKey): junta prateleiras de mesmo nome no Explorar. */
  nameKey: string;
  description: string | null;
  color: string;
};

/*
 * Confere e limpa nome, descrição e cor. Devolve a mensagem de erro em vez
 * de lançar (a API responde 400 com ela).
 */
export function parseShelfInput(raw: {
  name?: unknown;
  description?: unknown;
  color?: unknown;
}): { value: ShelfInput } | { error: string } {
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  const description =
    typeof raw.description === "string" ? raw.description.trim() : "";

  if (!name) return { error: "Dê um nome à prateleira." };

  if (name.length > SHELF_NAME_MAX) {
    return { error: `O nome pode ter até ${SHELF_NAME_MAX} caracteres.` };
  }

  if (description.length > SHELF_DESCRIPTION_MAX) {
    return { error: `A descrição pode ter até ${SHELF_DESCRIPTION_MAX} caracteres.` };
  }

  return {
    value: {
      name,
      nameKey: normalizeText(name),
      description: description || null,
      color: isShelfColor(raw.color) ? raw.color : DEFAULT_SHELF_COLOR,
    },
  };
}

/* Ids vindos do navegador (livros, prateleiras): só inteiros positivos, sem repetir. */
export function parseIds(value: unknown): number[] {
  if (!Array.isArray(value)) return [];

  const ids = value.filter(
    (id): id is number => Number.isSafeInteger(id) && id > 0,
  );

  return [...new Set(ids)];
}

/*
 * Chave de cada prateleira na arrumação da estante (preferência
 * `library.shelfLayout`): as de tipo, a de séries (abas) e as da pessoa
 * (visão por prateleiras) na mesma lista.
 */
export function typeShelfKey(type: string) {
  return `type:${type}`;
}

export function ownShelfKey(id: number) {
  return `shelf:${id}`;
}

/* A prateleira de séries (as séries da pessoa, não os livros). */
export const SERIES_SHELF_KEY = "series";

/*
 * Nova ordem ao subir (-1) ou descer (+1) uma prateleira. `order` tem todas
 * as chaves; `shown` só as que aparecem na estante (tipo sem livros não
 * aparece), e a troca é com a vizinha que aparece.
 */
export function moveShelfKey(
  order: string[],
  shown: string[],
  key: string,
  direction: -1 | 1,
): string[] {
  const neighbor = shown[shown.indexOf(key) + direction];

  if (!neighbor) return order;

  const next = [...order];
  const from = next.indexOf(key);
  const to = next.indexOf(neighbor);

  [next[from], next[to]] = [next[to], next[from]];

  return next;
}

/*
 * Põe as prateleiras na ordem salva. As que não estão nela (uma nova, por
 * exemplo) vêm depois, na ordem em que chegaram. Marca as minimizadas.
 */
export function arrangeShelves<T extends { key: string }>(
  items: T[],
  layout: { order: string[]; collapsed: string[] },
): (T & { collapsed: boolean })[] {
  const rank = new Map(layout.order.map((key, index) => [key, index]));
  const collapsed = new Set(layout.collapsed);

  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const rankA = rank.get(a.item.key) ?? layout.order.length + a.index;
      const rankB = rank.get(b.item.key) ?? layout.order.length + b.index;

      return rankA - rankB;
    })
    .map(({ item }) => ({ ...item, collapsed: collapsed.has(item.key) }));
}

export function shelvesByBook(
  books: { id: number; shelves: { shelfId: number }[] }[],
  shelves: ShelfSummary[],
): Record<number, ShelfSummary[]> {
  const byId = new Map(shelves.map((shelf) => [shelf.id, shelf]));
  const result: Record<number, ShelfSummary[]> = {};

  for (const book of books) {
    const list = book.shelves
      .map((link) => byId.get(link.shelfId))
      .filter((shelf): shelf is ShelfSummary => Boolean(shelf));

    if (list.length > 0) result[book.id] = list;
  }

  return result;
}
