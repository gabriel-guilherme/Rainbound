/*
 * Livros privados (Book.isPrivate) só aparecem para o dono. Filtro para
 * as consultas que mostram livros de alguém para outra pessoa.
 */
export function visibleBooks(isOwner: boolean) {
  return isOwner ? {} : { isPrivate: false };
}

/*
 * Para listas com livros de várias pessoas: os de `viewerId`, todos; dos
 * outros, só os públicos. Sem `viewerId`, só os públicos.
 */
export function visibleBooksFor(viewerId: string | null) {
  return viewerId ? { OR: [{ userId: viewerId }, { isPrivate: false }] } : { isPrivate: false };
}
