import { OpenAPIHono } from "@hono/zod-openapi";

import { ApiErrorSchema } from "@rainbound/core/common/contracts";

import { validationBody } from "./errors";
import type { AppEnv } from "./types";

/* Roteador com validação pelos contratos: entrada inválida responde 400 no formato ApiError. */
export function createRouter() {
  return new OpenAPIHono<AppEnv>({
    defaultHook: (result, c) => {
      if (!result.success) return c.json(validationBody(result.error), 400);
    },
  });
}

export const json = <T>(schema: T, description: string) => ({
  content: { "application/json": { schema } },
  description,
});

const errorResponse = (description: string) => json(ApiErrorSchema, description);

/* Respostas de erro comuns às rotas com login. */
export const authErrors = {
  400: errorResponse("Dados inválidos"),
  401: errorResponse("Sem sessão"),
  403: errorResponse("Conta não aprovada ou origem não permitida"),
} as const;

export const notFound = { 404: errorResponse("Não encontrado (ou não é seu)") } as const;

export const errorResponses = {
  conflict: { 409: errorResponse("Recusado pela regra (ex.: volume ocupado na série)") },
  storageLimit: { 413: errorResponse("Sem espaço na conta") },
} as const;

export const security: Record<string, string[]>[] = [{ cookieAuth: [] }, { bearerAuth: [] }];
