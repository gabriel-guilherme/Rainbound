/*
 * Explorar: regras das listas (compartilhado entre servidor e navegador):
 * quais listas existem e onde aparecem, modos de comparação, limites e
 * períodos, e os links e textos dos itens. O que vem na URL fica em
 * params.ts; as chaves que ligam os livros às obras, em keys.ts.
 */

/*
 * O que um item das listas é e com o que ele é comparado:
 * - "obras": cada obra, inclusive os volumes de série (comparados com as
 *   obras soltas);
 * - "series": cada série inteira;
 * - "misto": obras soltas e séries juntas (só o Catálogo, em "Tudo").
 */
export type ItemMode = "obras" | "series" | "misto";

/*
 * Listas de obras (`?lista=`): cada uma é uma fileira da vitrine e, no
 * "Ver tudo", a grade inteira naquela ordem. A busca usa "mais-lidas".
 */
export const EXPLORE_LISTS = {
  "em-alta": {
    title: "Em alta",
    hint: "Quem terminou de ler nos últimos 30 dias (numa série em andamento, quem ficou em dia).",
  },
  "bem-avaliadas": { title: "Mais bem avaliadas", hint: "Média das notas, com mais peso para quem tem mais avaliações." },
  novas: { title: "Chegaram agora", hint: "As obras que entraram no Rainbound por último." },
  desejadas: { title: "Mais desejadas", hint: "Mais gente com “Quero ler”." },
  "mais-lidas": { title: "Mais lidas", hint: "Quantas pessoas têm a obra na estante." },
  "seguindo-lendo": {
    title: "Quem você segue está lendo",
    hint: "O que está em “Lendo” na estante de quem você segue (perfis públicos).",
  },
  todas: { title: "Catálogo", hint: "Tudo o que está no Rainbound, de A a Z." },
} as const;

export type ExploreList = keyof typeof EXPLORE_LISTS;

/* Fileiras da vitrine, nesta ordem. */
export const SHOWCASE_LISTS: ExploreList[] = ["em-alta", "seguindo-lendo", "bem-avaliadas", "novas", "desejadas"];

/* Fileiras que ganham slide no destaque (a de quem você segue fica só na fileira). */
export const HERO_LISTS: ExploreList[] = ["em-alta", "bem-avaliadas", "novas", "desejadas"];

/* Listas que sempre contam só quem a pessoa segue. */
export const FOLLOWING_LISTS: ExploreList[] = ["seguindo-lendo"];

export const EXPLORE_PAGE_SIZE = 24;
export const SHOWCASE_ROW_SIZE = 12;
export const RANKING_SIZE = 10;
export const RANKING_SIDE_SIZE = 5;
export const ALSO_READ_SIZE = 8;

/* Explorar vazio (ninguém tem livro público ainda). */
export const EXPLORE_EMPTY_TEXT =
  "Ainda não há obras por aqui. Elas aparecem quando alguém coloca um livro público na estante.";

/*
 * Prateleiras das pessoas (Explorar): um nome só aparece quando pelo
 * menos tantas pessoas o usam, para não expor uma prateleira pessoal
 * ("Presente da Ana") de uma pessoa só.
 */
export const SHELF_TAG_MIN_PEOPLE = 2;
export const SHELF_TAG_LIMIT = 24;

/* Números da comunidade: tempo de leitura na semana, obras terminadas no mês. */
export const COMMUNITY_WEEK_DAYS = 7;
export const COMMUNITY_MONTH_DAYS = 30;

/*
 * Leituras terminadas nesse período contam para "Em alta". Também está
 * na view explore_item_stats (migration): mudou aqui, recriar a view.
 */
export const TRENDING_DAYS = 30;

/*
 * Média ponderada (bayesiana) de "Mais bem avaliadas", calculada no SQL
 * (lib/works/sql.ts e a view explore_item_stats, que precisa ser recriada
 * se isto mudar): com poucas notas, a média puxa para a média geral.
 * Uma obra com uma nota 5 não passa outra com vinte notas 4,8.
 */
export const RANKING_MIN_RATERS = 3;

/*
 * Idade máxima dos números já calculados do Explorar (explore_item_stats):
 * passou disso, a próxima visita atualiza em segundo plano (lib/works/stats.ts).
 */
export const EXPLORE_STATS_MAX_AGE_MS = 5 * 60 * 1000;

export function workHref(id: number) {
  return `/explorar/obra/${id}`;
}

export function seriesHref(id: number) {
  return `/explorar/serie/${id}`;
}

/* Página de um item das listas: a da obra ou a da série. */
export function itemHref(item: { kind: "work" | "series"; id: number }) {
  return item.kind === "series" ? seriesHref(item.id) : workHref(item.id);
}

/* Chave única de um item nas listas (obra e série podem ter o mesmo id). */
export function itemKey(item: { kind: "work" | "series"; id: number }) {
  return `${item.kind}:${item.id}`;
}

/* "Série · 37 vol." (sem total conhecido, só "Série"). */
export function seriesLabel(totalVolumes: number | null) {
  return totalVolumes ? `Série · ${totalVolumes} vol.` : "Série";
}

/* "4,3" com uma casa, como a interface mostra notas. */
export function formatAverage(value: number) {
  return value.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

/* "1 leitor", "3 leitores". */
export function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

/*
 * O número que ordena cada lista, embaixo do cartão: "5 terminaram", "★ 4,6 · 9 notas"...
 * Em alta, numa série em andamento (sem total de volumes): "3 em dia".
 */
export function listStat(
  list: ExploreList,
  item: {
    kind: "work" | "series";
    totalVolumes: number | null;
    readers: number;
    average: number | null;
    raters: number;
    trending: number;
    wanting: number;
    reading: number;
  },
) {
  switch (list) {
    case "seguindo-lendo":
      return plural(item.reading, "pessoa lendo", "pessoas lendo");
    case "em-alta":
      return item.kind === "series" && item.totalVolumes === null
        ? `${item.trending} em dia`
        : plural(item.trending, "terminou", "terminaram");
    case "bem-avaliadas":
      return item.average === null ? "Sem notas" : `★ ${formatAverage(item.average)} · ${plural(item.raters, "nota", "notas")}`;
    case "desejadas":
      return plural(item.wanting, "quer ler", "querem ler");
    default:
      return plural(item.readers, "leitor", "leitores");
  }
}
