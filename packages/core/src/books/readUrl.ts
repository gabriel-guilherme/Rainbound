/*
 * Link para ler fora do site (`Book.readUrl`), para livros sem arquivo.
 * Compartilhado: o cadastro e a edição conferem no servidor; a página e a
 * janela rápida mostram o site no botão. Só o dono vê o link.
 */

export const MAX_READ_URL_LENGTH = 2048;

/*
 * Link válido (só http/https, para o botão não virar `javascript:`),
 * aparado; vazio devolve null. Inválido devolve undefined, para quem
 * chama decidir (a edição mantém o que estava).
 */
export function parseReadUrl(value: unknown): string | null | undefined {
  if (typeof value !== "string") return undefined;

  const trimmed = value.trim();

  if (!trimmed) return null;
  if (trimmed.length > MAX_READ_URL_LENGTH) return undefined;

  try {
    const url = new URL(trimmed);

    return url.protocol === "http:" || url.protocol === "https:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}

/* Site do link para o botão ("Ler em mangadex.org"), sem o "www.". */
export function readUrlHost(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

/* Texto do botão que abre o link. */
export function readUrlLabel(url: string) {
  const host = readUrlHost(url);

  return host ? `Ler em ${host}` : "Abrir link de leitura";
}
