/*
 * Regras das notas do livro (BookNote), no servidor e no navegador.
 */

export const MAX_NOTE_LENGTH = 2000;
export const MAX_NOTE_LOCATION_LENGTH = 30;

export type BookNoteItem = {
  id: number;
  text: string;
  location: string | null;
  /* Posição no widget "Anotações em destaque"; vazio: fora. */
  featuredPosition: number | null;
  createdAt: Date;
  updatedAt: Date;
};

export type ParsedNote = { text: string; location: string | null } | { error: string };

/*
 * Texto (obrigatório, até MAX_NOTE_LENGTH, quebras de linha mantidas) e
 * página ou capítulo (opcional, uma linha). Inválido: `{ error }`.
 */
export function parseNoteInput(value: { text: unknown; location: unknown }): ParsedNote {
  if (typeof value.text !== "string" || (value.location != null && typeof value.location !== "string")) {
    return { error: "Nota inválida." };
  }

  const text = value.text.trim();
  const location = (value.location ?? "").replace(/\s+/g, " ").trim();

  if (!text) {
    return { error: "Escreva a nota." };
  }

  if (text.length > MAX_NOTE_LENGTH) {
    return { error: `A nota pode ter até ${MAX_NOTE_LENGTH} caracteres.` };
  }

  if (location.length > MAX_NOTE_LOCATION_LENGTH) {
    return { error: `A página ou capítulo pode ter até ${MAX_NOTE_LOCATION_LENGTH} caracteres.` };
  }

  return { text, location: location || null };
}
