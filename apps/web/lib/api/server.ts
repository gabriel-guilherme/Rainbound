import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { notFound } from "next/navigation";

import { parseResponse, type ResponseSchema } from "@rainbound/core/common/parseResponse";

import { setClientIpHeaders } from "./clientIp";

/*
 * Cliente da API (apps/api) para Server Components e Server Actions. Repassa
 * o cookie da pessoa (a API lê a mesma sessão). Datas voltam como Date (o
 * JSON traz texto ISO); com `schema`, a resposta também é conferida pelo
 * contrato (o contracts.ts do assunto no core; core/common/parseResponse.ts).
 * Sem schema, o tipo vem do caso de uso do
 * core (`apiRequest<Awaited<ReturnType<typeof f>>>`). Só no servidor.
 */

const API_URL = (process.env.API_URL ?? "http://localhost:4000").replace(/\/$/, "");

export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

type Schema<T> = ResponseSchema<T>;

/* Date em JSON (toISOString): volta a ser Date, como o Prisma devolvia. */
const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;

function reviveDates(_key: string, value: unknown) {
  return typeof value === "string" && ISO_DATE_TIME.test(value) ? new Date(value) : value;
}

type QueryValue = string | number | boolean | null | undefined;

type RequestOptions<T> = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  query?: Record<string, QueryValue>;
  json?: unknown;
  form?: FormData;
  schema?: Schema<T>;
};

async function forwardedHeaders() {
  const incoming = await headers();
  const outgoing = new Headers({ accept: "application/json" });
  const cookie = incoming.get("cookie");
  const userAgent = incoming.get("user-agent");

  if (cookie) outgoing.set("cookie", cookie);
  if (userAgent) outgoing.set("user-agent", userAgent);
  setClientIpHeaders(outgoing, incoming);

  return outgoing;
}

function buildUrl(path: string, query?: Record<string, QueryValue>) {
  const url = new URL(`${API_URL}${path}`);

  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, String(value));
  }

  return url;
}

export async function apiRequest<T = unknown>(path: string, options: RequestOptions<T> = {}): Promise<T> {
  const requestHeaders = await forwardedHeaders();
  let body: BodyInit | undefined;

  if (options.form) {
    body = options.form;
  } else if (options.json !== undefined) {
    body = JSON.stringify(options.json);
    requestHeaders.set("content-type", "application/json");
  }

  const response = await fetch(buildUrl(path, options.query), {
    method: options.method ?? "GET",
    headers: requestHeaders,
    body,
    cache: "no-store",
  });
  const text = await response.text();
  const payload: unknown = text ? JSON.parse(text, reviveDates) : null;

  if (!response.ok) {
    const error = (payload as { error?: { code?: string; message?: string } } | null)?.error;

    throw new ApiRequestError(
      response.status,
      error?.code ?? "INTERNAL",
      error?.message ?? `A API respondeu ${response.status}.`,
    );
  }

  if (!options.schema) return payload as T;

  /* Pula itens de lista com valor que este deploy ainda não conhece (a API pode ter subido antes). */
  return parseResponse(options.schema, payload, (dropped) => {
    console.warn(`[api] ${path}: ${dropped} item(ns) com valor desconhecido foram pulados.`);
  });
}

/* Erro que a pessoa pode ler e corrigir (validação, regra, espaço): vira `{ error }` nas actions. */
export function isUserFacingError(error: unknown): error is ApiRequestError {
  return (
    error instanceof ApiRequestError &&
    ["VALIDATION", "CONFLICT", "STORAGE_LIMIT"].includes(error.code)
  );
}

/*
 * Depois de uma mudança pela API: as páginas do Next são dinâmicas e leem da
 * API a cada visita; isto limpa o cache do roteador para elas recarregarem.
 */
export function refreshPages() {
  revalidatePath("/", "layout");
}

/*
 * Mudança pela API numa Server Action: recarrega as páginas depois
 * (`refresh: false` para o que a tela já atualiza sozinha, ex.: curtidas).
 */
export async function apiAction<T = unknown>(
  path: string,
  options: RequestOptions<T> & { refresh?: boolean } = {},
): Promise<T> {
  const { refresh = true, ...request } = options;
  const result = await apiRequest<T>(path, { method: "POST", ...request });

  if (refresh) refreshPages();

  return result;
}

/* Como apiAction, mas erro que a pessoa pode corrigir volta como `{ error }`. */
export async function apiActionResult<T = unknown>(
  path: string,
  options: RequestOptions<T> & { refresh?: boolean } = {},
): Promise<T | { error: string }> {
  try {
    return await apiAction<T>(path, options);
  } catch (error) {
    if (isUserFacingError(error)) return { error: error.message };

    throw error;
  }
}

/* Leitura de uma página: recurso inexistente (ou de outra pessoa) vira a página 404 do Next. */
export async function apiPageData<T>(path: string, options: RequestOptions<T> = {}): Promise<T> {
  try {
    return await apiRequest<T>(path, options);
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) notFound();

    throw error;
  }
}

/* Leitura ou ação cujo alvo pode não existir (ou não ser visível): 404 vira null. */
export async function apiRequestOrNull<T>(path: string, options: RequestOptions<T> = {}): Promise<T | null> {
  try {
    return await apiRequest<T>(path, options);
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) return null;

    throw error;
  }
}
