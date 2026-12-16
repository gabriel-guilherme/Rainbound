/*
 * Regras do perfil que valem no servidor e no navegador. O avatar tem as
 * dele em profile/avatar.ts.
 */

export const MAX_BIO_LENGTH = 160;

/*
 * Frase de apresentação: uma linha, sem espaços repetidos, até
 * MAX_BIO_LENGTH caracteres. Vazia vira null. Texto inválido: undefined.
 */
export function parseBio(value: unknown): string | null | undefined {
  if (typeof value !== "string") return undefined;

  const bio = value.replace(/\s+/g, " ").trim();

  if (bio.length > MAX_BIO_LENGTH) return undefined;

  return bio || null;
}

export const MAX_DISPLAY_NAME_LENGTH = 40;

/*
 * Nome de exibição (User.name): uma linha, sem espaços repetidos, até
 * MAX_DISPLAY_NAME_LENGTH caracteres. Vazio vira null (quem chama usa o
 * nome de usuário no lugar). Texto inválido: undefined.
 */
export function parseDisplayName(value: unknown): string | null | undefined {
  if (typeof value !== "string") return undefined;

  const name = value.replace(/\s+/g, " ").trim();

  if (name.length > MAX_DISPLAY_NAME_LENGTH) return undefined;

  return name || null;
}

/* Usuário do endereço (/u/<username>): o plugin guarda em minúsculas. */
export function normalizeUsername(value: string) {
  return value.trim().toLowerCase();
}

/*
 * Mesmas regras do plugin de username (auth/server.ts): 3 a 20
 * letras sem acento, números ou _.
 */
export const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,20}$/;
export const USERNAME_RULE_MESSAGE =
  "O nome de usuário deve ter de 3 a 20 letras sem acento, números ou _.";

export function parseUsername(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;

  const username = value.trim();

  return USERNAME_PATTERN.test(username) ? username : undefined;
}

export const MAX_PEOPLE_QUERY_LENGTH = 50;

/* Texto da busca de pessoas: sem "@" no começo e sem espaços nas pontas. */
export function normalizePeopleQuery(value: unknown) {
  if (typeof value !== "string") return "";

  return value.trim().replace(/^@+/, "").slice(0, MAX_PEOPLE_QUERY_LENGTH);
}

/* Até quantas pessoas as listas de seguidores e seguindo mostram. */
export const FOLLOW_LIST_LIMIT = 200;
