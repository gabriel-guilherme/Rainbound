import { z } from "zod";

import { IdParamSchema } from "@rainbound/core/common/contracts";
import { BookmarkInputSchema, BookmarkParamsSchema, BookmarkRenameSchema, BookmarkSchema, OfflinePackageSchema, ProgressDataSchema } from "@rainbound/core/reading/contracts";
import { DailyGoalSchema, ReadingTimeSchema, StreakSummarySchema } from "@rainbound/core/streak/contracts";
import { NotFoundError } from "@rainbound/core/common/errors";
import { applyOfflineSync, parseOfflineSync } from "@rainbound/core/offline/server/sync";
import { isMissingBookError } from "@rainbound/core/reading/server/progress";
import {
  createBookmark,
  deleteBookmark,
  getOfflineBookPackage,
  renameBookmark,
  saveBookProgress,
  setBookProgress,
} from "@rainbound/core/reading/server/readerCommands";
import { RuleError } from "@rainbound/core/common/errors";
import { recordReadingTimeEntries, updateDailyGoal } from "@rainbound/core/streak/server/commands";

import { endpoint } from "../http/endpoint";
import { rule } from "../http/errors";
import { createRouter } from "../http/openapi";
import { requestTimeZone } from "../http/timeZone";

export const readerRoutes = createRouter();
const tags = ["Leitor"];

endpoint(readerRoutes, {
  method: "post",
  path: "/books/{id}/reading-progress",
  tags,
  summary: "Salvamento automático do leitor (só avança; ajusta o status)",
  params: IdParamSchema,
  body: ProgressDataSchema,
  response: z.object({ saved: z.boolean() }),
  handler: async ({ user, params, body }) => {
    try {
      return { saved: await saveBookProgress(user.id, params.id, body) };
    } catch (error) {
      if (isMissingBookError(error)) throw new NotFoundError("Livro não encontrado.");
      throw error;
    }
  },
});

endpoint(readerRoutes, {
  method: "put",
  path: "/books/{id}/reading-progress",
  tags,
  summary: '"Salvar aqui": grava a posição mesmo que seja anterior à salva',
  params: IdParamSchema,
  body: ProgressDataSchema,
  handler: ({ user, params, body }) => setBookProgress(user.id, params.id, body),
});

endpoint(readerRoutes, {
  method: "post",
  path: "/books/{id}/bookmarks",
  tags,
  summary: "Cria um marcador",
  params: IdParamSchema,
  body: BookmarkInputSchema,
  response: BookmarkSchema,
  status: 201,
  handler: ({ user, params, body }) => createBookmark(user.id, params.id, body.name, body.position),
});

endpoint(readerRoutes, {
  method: "patch",
  path: "/books/{id}/bookmarks/{bookmarkId}",
  tags,
  summary: "Troca o nome do marcador",
  params: BookmarkParamsSchema,
  body: BookmarkRenameSchema,
  response: BookmarkSchema,
  handler: ({ user, params, body }) => renameBookmark(user.id, params.id, params.bookmarkId, body.name),
});

endpoint(readerRoutes, {
  method: "delete",
  path: "/books/{id}/bookmarks/{bookmarkId}",
  tags,
  summary: "Apaga um marcador",
  params: BookmarkParamsSchema,
  handler: ({ user, params }) => deleteBookmark(user.id, params.id, params.bookmarkId),
});

endpoint(readerRoutes, {
  method: "get",
  path: "/books/{id}/offline-package",
  tags,
  summary: "Tudo o que o leitor offline precisa do livro (URL do arquivo, progresso, marcadores...)",
  params: IdParamSchema,
  response: OfflinePackageSchema,
  handler: ({ user, params, c }) => getOfflineBookPackage(user.id, params.id, requestTimeZone(c)),
});

endpoint(readerRoutes, {
  method: "post",
  path: "/offline/sync",
  tags,
  summary: "Sobe as mudanças feitas offline e devolve o estado dos livros baixados",
  body: z.record(z.string(), z.unknown()),
  response: z.unknown(),
  handler: async ({ user, c }) => {
    const parsed = parseOfflineSync(await c.req.json());

    if (!parsed) throw new RuleError("Pedido inválido.");

    const { states } = await applyOfflineSync(user.id, parsed);

    return { books: states };
  },
});

endpoint(readerRoutes, {
  method: "put",
  path: "/streak/goal",
  tags: ["Sequência"],
  summary: "Meta diária de leitura (minutos)",
  body: DailyGoalSchema,
  response: z.object({ summary: StreakSummarySchema }),
  handler: async ({ user, body, c }) => rule(await updateDailyGoal(user.id, body.minutes, requestTimeZone(c))),
});

endpoint(readerRoutes, {
  method: "post",
  path: "/streak/reading-time",
  tags: ["Sequência"],
  summary: "Tempo lido por dia (a cada minuto e ao fechar a aba); devolve a sequência",
  body: ReadingTimeSchema,
  response: StreakSummarySchema,
  handler: ({ user, body }) => recordReadingTimeEntries(user.id, body.timeZone, body.entries),
});
