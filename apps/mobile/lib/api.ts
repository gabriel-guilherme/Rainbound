import type { z } from "zod";

import type { ApiErrorBody } from "@rainbound/contracts/common";

import { authClient } from "./auth";
import { API_URL } from "./config";

/* Erro da API com o status e o código ({ error: { code, message } }). */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

type RequestOptions<T> = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  json?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  /* Confere a resposta com o schema do contrato (packages/contracts). */
  schema?: z.ZodType<T>;
};

function timeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}

/*
 * Chamada à API (/v1/...) com a sessão do aparelho e o fuso dele (o mesmo
 * cabeçalho X-Time-Zone que o site manda). Erro vira ApiError.
 */
export async function apiFetch<T = unknown>(path: string, options: RequestOptions<T> = {}): Promise<T> {
  const url = new URL(`${API_URL}${path}`);

  for (const [key, value] of Object.entries(options.query ?? {})) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  const cookie = await authClient.getCookie();
  const zone = timeZone();

  if (cookie) headers.Cookie = cookie;
  if (zone) headers["X-Time-Zone"] = zone;
  if (options.json !== undefined) headers["Content-Type"] = "application/json";

  const response = await fetch(url.toString(), {
    method: options.method ?? "GET",
    headers,
    body: options.json !== undefined ? JSON.stringify(options.json) : undefined,
  });
  const text = await response.text();
  const payload: unknown = text ? JSON.parse(text) : null;

  if (!response.ok) {
    const error = (payload as ApiErrorBody | null)?.error;

    throw new ApiError(response.status, error?.code ?? "INTERNAL", error?.message ?? `A API respondeu ${response.status}.`);
  }

  return options.schema ? options.schema.parse(payload) : (payload as T);
}
