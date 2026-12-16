/*
 * "Anotações em destaque": anotações (BookNote) que a pessoa escolhe
 * mostrar no perfil, na ordem de `BookNote.featuredPosition`. Anotação de
 * livro privado só aparece para o dono.
 */

export const MAX_FEATURED_NOTES = 12;

export const FEATURED_NOTES_LIMIT_MESSAGE = `O destaque cabe ${MAX_FEATURED_NOTES} anotações. Tire uma para pôr esta.`;

/* Ordem da vitrine: a posição e, num empate improvável, a mais antiga. */
export const FEATURED_NOTES_ORDER = [{ featuredPosition: "asc" as const }, { id: "asc" as const }];
