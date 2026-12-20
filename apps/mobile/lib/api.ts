import type { ApiErrorBody } from "@rainbound/core/common/contracts";
import { APP_VERSION_HEADER } from "@rainbound/core/common/appVersion";
import { parseResponse, type ResponseSchema } from "@rainbound/core/common/parseResponse";

import { markAppOutdated } from "./appUpdate";
import { authClient } from "./auth";
import { API_URL, APP_VERSION } from "./config";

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
  /*
   * Confere a resposta com o schema do contrato (o contracts.ts do assunto no
   * core), pulando itens de lista com valor que esta versão do app não conhece.
   */
  schema?: ResponseSchema<T>;
};

function timeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}

/*
 * Chamada à API com a sessão, o fuso do aparelho (X-Time-Zone, como o site) e
 * a versão do app (X-App-Version). Erro vira ApiError; 426 (app abaixo da
 * versão mínima) também cobre o app com a tela de atualizar.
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
  if (APP_VERSION) headers[APP_VERSION_HEADER] = APP_VERSION;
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

    if (response.status === 426) markAppOutdated(error?.message ?? "Atualize o app para continuar.");

    throw new ApiError(response.status, error?.code ?? "INTERNAL", error?.message ?? `A API respondeu ${response.status}.`);
  }

  if (!options.schema) return payload as T;

  return parseResponse(options.schema, payload, (dropped) => {
    console.warn(`[api] ${path}: ${dropped} item(ns) com valor desconhecido por esta versão do app foram pulados.`);
  });
}
