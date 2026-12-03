/*
 * Domínios de onde uma capa pode vir. A mesma lista libera as imagens no
 * `next.config.ts` e filtra o `coverUrl` que chega do formulário: uma capa
 * de outro domínio faria o `next/image` quebrar a página onde ela aparece.
 */
export const COVER_HOSTS = [
  { protocol: "https", hostname: "res.cloudinary.com" },
  { protocol: "https", hostname: "covers.openlibrary.org" },
  { protocol: "https", hostname: "s4.anilist.co" },
  { protocol: "https", hostname: "static.metron.cloud" },
  { protocol: "https", hostname: "books.google.com" },
  { protocol: "http", hostname: "books.google.com" },
] as const;

/* A URL se for de um domínio da lista; senão null (livro fica sem capa). */
export function allowedCoverUrl(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;

  try {
    const url = new URL(value.trim());
    const allowed = COVER_HOSTS.some(
      (host) => url.protocol === `${host.protocol}:` && url.hostname === host.hostname,
    );

    return allowed ? url.toString() : null;
  } catch {
    return null;
  }
}

/*
 * Capa que dá para levar de uma obra do Explorar para a estante de outra
 * pessoa: a de um catálogo. A enviada por alguém (Cloudinary) é dessa
 * pessoa e some quando ela apaga o livro.
 */
export function shareableCoverUrl(value: string | null): string | null {
  const allowed = allowedCoverUrl(value);

  return allowed && new URL(allowed).hostname !== "res.cloudinary.com" ? allowed : null;
}
