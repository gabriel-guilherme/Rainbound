import { z } from "zod";

import { BookSchema, ReadingProgressSchema, SpineBookSchema } from "@rainbound/core/books/contracts";
import { IdParamSchema } from "@rainbound/core/common/contracts";
import { LibrarySpineListSchema, ListSpinesQuerySchema } from "@rainbound/core/library/contracts";
import { AccountSummarySchema, BookPageSchema, HomeDataSchema, LibraryContextSchema } from "@rainbound/core/pages/contracts";
import { PreferencesSchema } from "@rainbound/core/preferences/contracts";
import { BookmarkSchema } from "@rainbound/core/reading/contracts";
import { NextVolumeSchema, SeriesSummarySchema } from "@rainbound/core/series/contracts";
import { FollowPersonSchema } from "@rainbound/core/social/contracts";
import { StreakSummarySchema } from "@rainbound/core/streak/contracts";

import { HOME_SECTION_IDS, type HomeSectionId } from "@rainbound/core/home/homeSections";
import { getAccountSummary } from "@rainbound/core/pages/server/account";
import { getActivityView } from "@rainbound/core/pages/server/activity";
import {
  getAdminBadges,
  getAdminReports,
  getAdminRequests,
  getAdminStreak,
  getAdminUsers,
  getExploreLinkStats,
  getReportModeration,
} from "@rainbound/core/pages/server/admin";
import { getBookPage } from "@rainbound/core/pages/server/bookPage";
import { getHomeData } from "@rainbound/core/pages/server/home";
import { listLibrarySpines } from "@rainbound/core/library/server/library";
import { getLibraryContext } from "@rainbound/core/pages/server/library";
import { getProfileFollows, getProfilePage } from "@rainbound/core/pages/server/profile";
import { getReaderView } from "@rainbound/core/pages/server/reader";
import { getSettings } from "@rainbound/core/pages/server/settings";
import { getRecentSpines } from "@rainbound/core/pages/server/newBook";
import { getShelfBookIds } from "@rainbound/core/shelves/server/shelves";
import { prisma } from "@rainbound/db";
import { getSeriesForBatch, getSeriesForOwner, listUserSeries } from "@rainbound/core/series/server/series";
import { getSeriesPrefill, getWorkPrefill } from "@rainbound/core/works/server/prefill";

import { endpoint } from "../http/endpoint";
import { found } from "../http/errors";
import { createRouter } from "../http/openapi";
import { requestTimeZone } from "../http/timeZone";

/*
 * Leituras das telas: o que cada página do site (e, depois, do app)
 * mostra, montado pelo core (packages/core/src/views e as consultas de cada
 * área). O tipo de cada resposta é o retorno da função do core.
 */

export const viewRoutes = createRouter();
const account = ["Conta"];

endpoint(viewRoutes, {
  method: "get",
  path: "/me/account",
  tags: account,
  summary: "Cabeçalho da conta: nome, avatar, preferências, Termos, notificações e pendências do admin",
  response: AccountSummarySchema,
  handler: ({ user }) => getAccountSummary(user),
});

endpoint(viewRoutes, {
  method: "get",
  path: "/me/home",
  tags: account,
  summary: "Início: continuar, sequência, preferências e as seções escolhidas",
  query: z.object({ sections: z.string().optional().meta({ description: "Seções separadas por vírgula" }) }),
  response: HomeDataSchema,
  handler: ({ user, query, c }) => {
    const sections = (query.sections ?? "")
      .split(",")
      .filter((id): id is HomeSectionId => (HOME_SECTION_IDS as readonly string[]).includes(id));

    return getHomeData(user.id, requestTimeZone(c), sections);
  },
});

endpoint(viewRoutes, {
  method: "get",
  path: "/books/{id}/page",
  tags: ["Livro"],
  summary: "Página do livro: o livro, prateleiras, edição em sequência do lote e o próximo volume",
  params: IdParamSchema,
  query: z.object({
    lote: z.string().optional(),
    volumes: z.string().optional(),
    de: z.string().optional(),
    ate: z.string().optional(),
  }),
  response: BookPageSchema,
  handler: ({ user, params, query }) => getBookPage(user.id, params.id, query.lote ? query : null),
});

endpoint(viewRoutes, {
  method: "get",
  path: "/library/recent-spines",
  tags: ["Estante"],
  summary: "Os últimos livros cadastrados, como lombadas",
  query: z.object({ take: z.coerce.number().int().min(1).max(48).optional() }),
  response: z.array(SpineBookSchema),
  handler: ({ user, query }) => getRecentSpines(user.id, query.take ?? 12),
});

endpoint(viewRoutes, {
  method: "get",
  path: "/library/spines",
  tags: ["Estante"],
  summary: "Todos os livros da estante com os filtros, só com o que a lombada mostra",
  query: ListSpinesQuerySchema,
  response: LibrarySpineListSchema,
  handler: ({ user, query }) => listLibrarySpines(user.id, query),
});

endpoint(viewRoutes, {
  method: "get",
  path: "/explore/works/{id}/prefill",
  tags: ["Explorar"],
  summary: '"Ajustar antes": o cadastro preenchido com uma obra do Explorar',
  params: IdParamSchema,
  response: z.unknown(),
  handler: async ({ user, params }) => found(await getWorkPrefill(user.id, params.id), "Obra não encontrada."),
});

endpoint(viewRoutes, {
  method: "get",
  path: "/explore/series/{id}/prefill",
  tags: ["Explorar"],
  summary: '"Ajustar antes": o cadastro de série preenchido (ou a série que a pessoa já tem ligada)',
  params: IdParamSchema,
  response: z.unknown(),
  handler: async ({ user, params }) => found(await getSeriesPrefill(user.id, params.id), "Série não encontrada."),
});

endpoint(viewRoutes, {
  method: "get",
  path: "/series/{id}/batch",
  tags: ["Séries"],
  summary: "A série para acrescentar volumes em lote",
  params: IdParamSchema,
  response: z.unknown(),
  handler: async ({ user, params }) => found(await getSeriesForBatch(user.id, params.id), "Série não encontrada."),
});

endpoint(viewRoutes, {
  method: "get",
  path: "/library/context",
  tags: ["Estante"],
  summary: "Escolhas salvas da estante, prateleiras e quantas séries",
  response: LibraryContextSchema,
  handler: ({ user }) => getLibraryContext(user.id),
});

endpoint(viewRoutes, {
  method: "get",
  path: "/shelves/{id}/book-ids",
  tags: ["Prateleiras"],
  summary: "Ids dos livros de uma prateleira (para o formulário de editar)",
  params: IdParamSchema,
  response: z.array(z.number().int()),
  handler: async ({ user, params }) => {
    found(await prisma.shelf.findFirst({ where: { id: params.id, userId: user.id }, select: { id: true } }));

    return getShelfBookIds(params.id);
  },
});

endpoint(viewRoutes, {
  method: "get",
  path: "/series",
  tags: ["Séries"],
  summary: "Séries da pessoa",
  response: z.array(SeriesSummarySchema),
  handler: ({ user }) => listUserSeries(user.id),
});

endpoint(viewRoutes, {
  method: "get",
  path: "/series/{id}",
  tags: ["Séries"],
  summary: "Uma série da pessoa com os volumes",
  params: IdParamSchema,
  response: z.unknown(),
  handler: async ({ user, params }) => found(await getSeriesForOwner(user.id, params.id), "Série não encontrada."),
});

const UsernameParamSchema = z.object({
  username: z.string().min(1).max(60).meta({ param: { name: "username", in: "path" } }),
});

endpoint(viewRoutes, {
  method: "get",
  path: "/profiles/{username}",
  tags: ["Perfil"],
  summary: "Perfil de uma pessoa para quem vê (números e se segue)",
  params: UsernameParamSchema,
  response: z.unknown(),
  handler: ({ user, params, c }) => getProfilePage(user.id, params.username, requestTimeZone(c)),
});

endpoint(viewRoutes, {
  method: "get",
  path: "/profiles/{username}/{direction}",
  tags: ["Perfil"],
  summary: "Seguidores (followers) ou seguindo (following) de um perfil",
  params: UsernameParamSchema.extend({
    direction: z.enum(["followers", "following"]).meta({ param: { name: "direction", in: "path" } }),
  }),
  response: z.object({ profile: z.record(z.string(), z.unknown()), people: z.array(FollowPersonSchema) }),
  handler: ({ user, params }) => getProfileFollows(user.id, params.username, params.direction),
});

endpoint(viewRoutes, {
  method: "get",
  path: "/activities/{key}",
  tags: ["Atividade"],
  summary: "Uma atividade com quem fez, os livros, as curtidas e a conversa",
  params: z.object({ key: z.string().min(1).max(200).meta({ param: { name: "key", in: "path" } }) }),
  response: z.unknown(),
  handler: ({ user, params, c }) => getActivityView(user.id, params.key, requestTimeZone(c)),
});

endpoint(viewRoutes, {
  method: "get",
  path: "/me/settings",
  tags: ["Conta"],
  summary: "Dados da conta para as Configurações (com bookCounts=true, quantos livros e arquivos)",
  query: z.object({ bookCounts: z.stringbool().optional() }),
  response: z.unknown(),
  handler: ({ user, query }) => getSettings(user.id, query.bookCounts ?? false),
});

const adminTags = ["Admin"];

endpoint(viewRoutes, {
  method: "get",
  path: "/admin/badges",
  tags: adminTags,
  access: "admin",
  summary: "Pedidos esperando e denúncias abertas",
  response: z.unknown(),
  handler: () => getAdminBadges(),
});

endpoint(viewRoutes, {
  method: "get",
  path: "/admin/requests",
  tags: adminTags,
  access: "admin",
  summary: "Pedidos de acesso: esperando e os últimos decididos",
  response: z.unknown(),
  handler: ({ user }) => getAdminRequests(user.id),
});

endpoint(viewRoutes, {
  method: "get",
  path: "/admin/users",
  tags: adminTags,
  access: "admin",
  summary: "Contas aprovadas e o espaço de cada uma",
  response: z.unknown(),
  handler: () => getAdminUsers(),
});

endpoint(viewRoutes, {
  method: "get",
  path: "/admin/explore",
  tags: adminTags,
  access: "admin",
  summary: "Livros ligados às obras do Explorar",
  response: z.unknown(),
  handler: () => getExploreLinkStats(),
});

endpoint(viewRoutes, {
  method: "get",
  path: "/admin/streak",
  tags: adminTags,
  access: "admin",
  summary: "Testes da sequência: a sequência e os últimos dias do admin",
  query: z.object({ days: z.coerce.number().int().min(1).max(400).optional() }),
  response: z.unknown(),
  handler: ({ user, query, c }) => getAdminStreak(user.id, requestTimeZone(c), query.days ?? 21),
});

endpoint(viewRoutes, {
  method: "get",
  path: "/admin/reports",
  tags: adminTags,
  access: "admin",
  summary: "Denúncias abertas e decididas, com a reincidência de cada conta",
  response: z.unknown(),
  handler: () => getAdminReports(),
});

endpoint(viewRoutes, {
  method: "get",
  path: "/admin/reports/{id}/moderation",
  tags: adminTags,
  access: "admin",
  summary: "O que dá para remover numa denúncia (comentário citado e livros da conta)",
  params: IdParamSchema,
  query: z.object({ commentId: z.coerce.number().int().optional(), targetId: z.string().optional() }),
  response: z.unknown(),
  handler: ({ query }) => getReportModeration(query.commentId ?? null, query.targetId ?? null, 200),
});

endpoint(viewRoutes, {
  method: "get",
  path: "/books/{id}/reader",
  tags: ["Leitor"],
  summary: "Abrir o leitor: o livro, a URL do arquivo, a sequência, as preferências e o próximo volume",
  params: IdParamSchema,
  response: z
    .object({
      book: BookSchema.extend({ progress: ReadingProgressSchema.nullable(), bookmarks: z.array(BookmarkSchema) }),
      url: z.string().meta({ description: "URL assinada do arquivo (vale 1 hora)" }),
      streak: StreakSummarySchema,
      preferences: PreferencesSchema,
      nextVolume: NextVolumeSchema.nullable(),
    })
    .meta({ id: "ReaderView" }),
  handler: ({ user, params, c }) => getReaderView(user.id, params.id, requestTimeZone(c)),
});
