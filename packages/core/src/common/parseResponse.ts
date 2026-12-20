import type { z } from "zod";

/*
 * Confere a resposta da API com o contrato, tolerando valores que o cliente
 * ainda não conhece. O app instalado pode ficar meses numa versão antiga
 * (e o site, por instantes, num deploy diferente do da API): um tipo novo
 * de notificação, de atividade ou um status novo chegariam como valor fora
 * do enum, e o zod recusaria a resposta inteira (a tela toda some).
 *
 * Aqui, se os únicos problemas forem valores desconhecidos dentro de listas
 * (enum ou união discriminada), esses itens saem e a conferência roda de
 * novo: o resto da lista aparece. Qualquer outro problema (campo faltando,
 * tipo errado, valor desconhecido fora de uma lista) continua sendo erro,
 * para bug de verdade não passar calado.
 *
 * Campo novo nunca é problema: o z.object ignora o que não conhece.
 */

export type ResponseSchema<T> = z.ZodType<T>;

type Issue = z.core.$ZodIssue;

/* Tentativas de tirar itens antes de desistir (cada rodada tira todos os que achou). */
const MAX_ROUNDS = 5;

function isUnknownValue(issue: Issue) {
  if (issue.code === "invalid_value") return true;

  return issue.code === "invalid_union" && "note" in issue && issue.note === "No matching discriminator";
}

/* Caminho até o item da lista mais interna no caminho do problema (ex.: ["groups", 3]). */
function listItemPath(issue: Issue): PropertyKey[] | null {
  for (let index = issue.path.length - 1; index >= 0; index -= 1) {
    if (typeof issue.path[index] === "number") return issue.path.slice(0, index + 1);
  }

  return null;
}

/* Cópia de listas e objetos simples (o resto, como Date, segue igual); sem structuredClone, que o Hermes do app pode não ter. */
function copyContainers(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(copyContainers);
  if (value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, copyContainers(item)]));
  }

  return value;
}

function removeItems(data: unknown, paths: PropertyKey[][]) {
  const copy = copyContainers(data);
  /* Do índice maior para o menor, para um item tirado não mudar a posição dos outros. */
  const sorted = [...paths].sort((a, b) => Number(b[b.length - 1]) - Number(a[a.length - 1]));
  const seen = new Set<string>();

  for (const path of sorted) {
    const key = path.map(String).join("/");

    if (seen.has(key)) continue;
    seen.add(key);

    const list = path.slice(0, -1).reduce<unknown>((node, step) => (node as Record<PropertyKey, unknown>)?.[step], copy);

    if (Array.isArray(list)) list.splice(Number(path[path.length - 1]), 1);
  }

  return copy;
}

/*
 * `onDrop` recebe quantos itens saíram e por quê (para o log); a resposta
 * conferida volta sem eles.
 */
export function parseResponse<T>(schema: ResponseSchema<T>, payload: unknown, onDrop?: (dropped: number, issues: Issue[]) => void): T {
  let current = payload;
  let dropped = 0;
  const droppedIssues: Issue[] = [];

  for (let round = 0; round <= MAX_ROUNDS; round += 1) {
    const result = schema.safeParse(current);

    if (result.success) {
      if (dropped > 0) onDrop?.(dropped, droppedIssues);

      return result.data;
    }

    const paths = result.error.issues.map((issue) => (isUnknownValue(issue) ? listItemPath(issue) : null));

    if (round === MAX_ROUNDS || paths.some((path) => path === null)) throw result.error;

    current = removeItems(current, paths as PropertyKey[][]);
    dropped += new Set(paths.map((path) => path!.map(String).join("/"))).size;
    droppedIssues.push(...result.error.issues);
  }

  throw new Error("parseResponse: inalcançável");
}
