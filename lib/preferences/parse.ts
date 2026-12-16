/*
 * Peças da validação das preferências (lib/preferences/*): tudo que vem
 * do banco ou do navegador passa por elas, e valor inválido vira o padrão.
 */

/* Valor de uma lista fixa; fora dela, o padrão. */
export function pickOption<T extends string>(values: readonly T[], value: unknown, fallback: T): T {
  return values.includes(value as T) ? (value as T) : fallback;
}

/* O valor como objeto simples (não array nem null), ou null. */
export function asObject(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}
