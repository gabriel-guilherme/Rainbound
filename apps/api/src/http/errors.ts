import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { ZodError } from "zod";

import type { ApiErrorBody, ApiErrorCode } from "@rainbound/core/common/contracts";
import { StorageLimitError } from "@rainbound/core/books/server/quota";
import { NotFoundError, RuleError } from "@rainbound/core/common/errors";

/*
 * Erros da API, sempre no formato ApiError ({ error: { code, message } }).
 * As regras do core lançam erros próprios; aqui eles viram status HTTP.
 * Erro inesperado vai para o log e responde 500 sem detalhes.
 */

export class ApiError extends Error {
  constructor(
    readonly status: ContentfulStatusCode,
    readonly code: ApiErrorCode,
    message: string,
  ) {
    super(message);
  }
}

export function errorBody(code: ApiErrorCode, message: string, issues?: ApiErrorBody["error"]["issues"]): ApiErrorBody {
  return { error: { code, message, ...(issues ? { issues } : {}) } };
}

export function validationBody(error: ZodError): ApiErrorBody {
  return errorBody(
    "VALIDATION",
    error.issues[0]?.message ?? "Dados inválidos.",
    error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
  );
}

export function handleError(error: Error, c: Context) {
  if (error instanceof ApiError) return c.json(errorBody(error.code, error.message), error.status);
  if (error instanceof NotFoundError) return c.json(errorBody("NOT_FOUND", error.message), 404);
  if (error instanceof StorageLimitError) return c.json(errorBody("STORAGE_LIMIT", error.message), 413);
  if (error instanceof RuleError) return c.json(errorBody("VALIDATION", error.message), 400);
  if (error instanceof HTTPException && error.status < 500) {
    return c.json(errorBody("VALIDATION", error.message), error.status);
  }

  console.error(`[api] ${c.req.method} ${c.req.path}:`, error);

  return c.json(errorBody("INTERNAL", "Algo deu errado. Tente de novo."), 500);
}

/*
 * Casos de uso do core devolvem `{ error }` quando a regra recusa (mensagem
 * pronta para a pessoa): vira 400. O resto passa como veio.
 */
/* Recurso que o core devolve como null quando não existe ou quem pede não pode ver: 404. */
export function found<T>(value: T | null | undefined, message = "Não encontrado."): T {
  if (value === null || value === undefined) throw new NotFoundError(message);

  return value;
}

export function rule<T>(result: T): Exclude<T, { error: string }> {
  if (result && typeof result === "object" && "error" in result && typeof result.error === "string") {
    throw new RuleError(result.error);
  }

  return result as Exclude<T, { error: string }>;
}
