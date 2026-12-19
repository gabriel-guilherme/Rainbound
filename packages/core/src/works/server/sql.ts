import { Prisma } from "@rainbound/db/client";
import type { ContentType } from "@rainbound/db/enums";

import { normalizeText } from "../../common/keys";
import type { CatalogMinRating, CatalogSort, ExploreScope } from "../params";
import { RANKING_MIN_RATERS, type ExploreList, type ItemMode } from "../rules";

/*
 * Peças de SQL das consultas do Explorar (lists.ts e alsoRead.ts): o que
 * é um item em cada modo, nome e capa de obra ou série, filtros, as ordens
 * das listas e do Catálogo e a média ponderada. Livros nas consultas: `b`
 * (Book), `w` (Work) e `u` (User); itens agregados: `s` (kind, id), com as
 * mesmas colunas vindo da view explore_item_stats ou da consulta ao vivo
 * (inclusive `score`, a nota ponderada, e `matchKey`).
 */

/* O item de um livro (pela obra \`alias\` dele) em cada modo: tipo e id. */
export function itemKind(mode: ItemMode, alias: string) {
  const w = Prisma.raw(alias);

  if (mode === "obras") return Prisma.sql`'work'`;
  if (mode === "series") return Prisma.sql`'series'`;
  return Prisma.sql`CASE WHEN ${w}."seriesId" IS NULL THEN 'work' ELSE 'series' END`;
}

export function itemId(mode: ItemMode, alias: string) {
  const w = Prisma.raw(alias);

  if (mode === "obras") return Prisma.sql`${w}.id`;
  if (mode === "series") return Prisma.sql`${w}."seriesId"`;
  return Prisma.sql`COALESCE(${w}."seriesId", ${w}.id)`;
}

/* No modo "series", só livros que são volume de série. */
export function modeFilter(mode: ItemMode) {
  return mode === "series" ? Prisma.sql`AND w."seriesId" IS NOT NULL` : Prisma.empty;
}

/*
 * Nome, autor, tipo, capa e total de volumes de um item \`s\` (kind, id): da
 * obra ou da série; a capa da série, se ela não tem, é a do primeiro
 * volume que tiver. \`seriesId\`: a série de uma obra que é volume.
 */
export const ITEM_DETAILS = Prisma.sql`COALESCE(wk.title, ws.name) AS title,
  COALESCE(wk.creator, ws.creator) AS creator,
  COALESCE(wk.type, ws.type) AS type,
  COALESCE(wk."coverUrl", ws."coverUrl", (
    SELECT v."coverUrl" FROM "Work" v
    WHERE v."seriesId" = ws.id AND v."coverUrl" IS NOT NULL
    ORDER BY v."volumeNumber" LIMIT 1
  )) AS "coverUrl",
  ws."totalVolumes",
  wk."seriesId"`;
export const ITEM_JOINS = Prisma.sql`LEFT JOIN "Work" wk ON s.kind = 'work' AND wk.id = s.id
  LEFT JOIN "WorkSeries" ws ON s.kind = 'series' AND ws.id = s.id`;

export function typeFilter(type: ContentType | null) {
  return type ? Prisma.sql`AND w.type = ${type}::"ContentType"` : Prisma.empty;
}

/* Busca no título ou nome e no sobrenome do autor (matchKey já está normalizado). */
export function queryFilter(query: string) {
  const text = normalizeText(query);

  return text ? Prisma.sql`AND s."matchKey" LIKE ${`%${text}%`}` : Prisma.empty;
}

/* As colunas de um item `s` que as listas devolvem. */
export const ITEM_COLUMNS = Prisma.sql`s.kind, s.id, s.title, s.creator, s.type, s."coverUrl", s."totalVolumes",
  s."seriesId", s.readers, s.average, s.raters, s.trending, s.wanting, s.reading`;

/* ---------- View explore_item_stats (as listas de todo mundo) ---------- */

/* Os itens da view em cada modo; o misto são as obras soltas e as séries. */
export function statsModeFilter(mode: ItemMode) {
  if (mode === "obras") return Prisma.sql`s.kind = 'work'`;
  if (mode === "series") return Prisma.sql`s.kind = 'series'`;
  return Prisma.sql`s.in_misto`;
}

export function statsTypeFilter(type: ContentType | null) {
  return type ? Prisma.sql`AND s.type = ${type}::"ContentType"` : Prisma.empty;
}

/*
 * A nota ponderada da view para o conjunto comparado: a média geral da
 * fórmula é a do modo e, com filtro, a do tipo, como na consulta ao vivo.
 */
export function statsScore(mode: ItemMode, type: ContentType | null) {
  const column = mode === "misto" ? "weighted_misto" : "weighted";

  return Prisma.raw(`v.${column}${type ? "_type" : ""}`);
}

/*
 * Só quem a pessoa segue, e só perfis públicos: com um perfil privado,
 * a lista entregaria o que essa pessoa lê. Visitante (null) não segue ninguém.
 */
export function scopeFilter(scope: ExploreScope, viewerId: string | null) {
  if (scope !== "seguindo") return Prisma.empty;
  if (!viewerId) return Prisma.sql`AND false`;

  return Prisma.sql`AND b."userId" IN (
    SELECT f."followedId" FROM "Follow" f
    JOIN "User" fu ON fu.id = f."followedId"
    WHERE f."followerId" = ${viewerId} AND fu."isProfilePublic"
  )`;
}

export function shelfFilter(shelfIds: number[] | undefined) {
  return shelfIds
    ? Prisma.sql`AND b.id IN (SELECT "bookId" FROM "ShelfBook" WHERE "shelfId" IN (${Prisma.join(shelfIds)}))`
    : Prisma.empty;
}

/*
 * Média ponderada (bayesiana) com a média geral `o.mean`, na consulta ao
 * vivo (vira o `score`; na view já vem calculada); ver RANKING_MIN_RATERS.
 */
export const MIN_RATERS = Prisma.raw(String(RANKING_MIN_RATERS));
export const WEIGHTED = Prisma.sql`(s.raters::float / (s.raters + ${MIN_RATERS})) * COALESCE(s.average, 0)
  + (${MIN_RATERS}::float / (s.raters + ${MIN_RATERS})) * o.mean`;

/* O que entra e a ordem de cada lista (`title` é o nome da obra ou da série). */
export const LIST_SQL: Record<ExploreList, { where: Prisma.Sql; order: Prisma.Sql }> = {
  "em-alta": {
    where: Prisma.sql`AND s.trending > 0`,
    order: Prisma.sql`s.trending DESC, s.readers DESC, title`,
  },
  "bem-avaliadas": {
    where: Prisma.sql`AND s.raters > 0`,
    order: Prisma.sql`s.score DESC, s.readers DESC, title`,
  },
  novas: {
    where: Prisma.empty,
    order: Prisma.sql`s.arrived DESC, s.kind, s.id DESC`,
  },
  desejadas: {
    where: Prisma.sql`AND s.wanting > 0`,
    order: Prisma.sql`s.wanting DESC, s.readers DESC, title`,
  },
  "mais-lidas": {
    where: Prisma.empty,
    order: Prisma.sql`s.readers DESC, s.average DESC NULLS LAST, title`,
  },
  "seguindo-lendo": {
    where: Prisma.sql`AND s.reading > 0`,
    order: Prisma.sql`s.reading_at DESC NULLS LAST, s.reading DESC, title`,
  },
  todas: {
    where: Prisma.empty,
    order: Prisma.sql`title, s.kind, s.id`,
  },
};

/* Ordens do Catálogo (todos entram; sem nota vão para o fim em "notas"). */
export const CATALOG_ORDER: Record<CatalogSort, Prisma.Sql> = {
  az: Prisma.sql`title, s.kind, s.id`,
  lidas: Prisma.sql`s.readers DESC, s.average DESC NULLS LAST, title`,
  notas: Prisma.sql`(s.raters > 0) DESC, s.score DESC, s.readers DESC, title`,
  novas: Prisma.sql`s.arrived DESC, s.kind, s.id DESC`,
};

export function minRatingFilter(minRating: CatalogMinRating | null | undefined) {
  return minRating ? Prisma.sql`AND s.average >= ${minRating}` : Prisma.empty;
}

/* Itens que quem vê já tem: algum exemplar dele (inclusive privado), no mesmo modo. */
export function hideMineFilter(hideMine: boolean | undefined, viewerId: string | null, mode: ItemMode) {
  return hideMine && viewerId
    ? Prisma.sql`AND NOT EXISTS (
        SELECT 1 FROM "Book" mb JOIN "Work" mw ON mw.id = mb."workId"
        WHERE mb."userId" = ${viewerId}
          AND ${itemKind(mode, "mw")} = s.kind AND ${itemId(mode, "mw")} = s.id
      )`
    : Prisma.empty;
}

/*
 * "Terminou" numa lista (Em alta): na obra, terminar o livro; na série, a
 * pessoa completar a série: ler todos os volumes de uma série com total
 * conhecido, ou, numa série em andamento (sem total), estar em dia (ter
 * lido o último volume que existe no Rainbound). Usa `p` (a pessoa e o
 * item, com read_count e read_max) e `st` (SERIES_TARGET).
 */
export const SERIES_TARGET = Prisma.sql`series_target AS (
  SELECT ws.id, ws."totalVolumes" AS total,
    (SELECT MAX(v."volumeNumber") FROM "Work" v WHERE v."seriesId" = ws.id) AS last_volume
  FROM "WorkSeries" ws
)`;

export const COMPLETED = Prisma.sql`(
  p.kind = 'work'
  OR (st.total IS NOT NULL AND p.read_count >= st.total)
  OR (st.total IS NULL AND p.read_max >= st.last_volume)
)`;
